//activate when tab is switched
chrome.tabs.onActivated.addListener(function(activeInfo)  {
    chrome.tabs.get(activeInfo.tabId, function(tab) {
        if (tab && tab.url) {
            const domain = getDomain(tab.url);
            handleDomainChange(domain);
        }
    });
});

function getDomain(url) {
    try {
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
            const parsedUrl = new URL(url);
            return parsedUrl.hostname;
        }
    }catch (error) {
        console.error("Error parsing URL:", error);
    }
    return null;
}
//activate when tab is updated
chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab && tab.url) {
        const domain = getDomain(tab.url);
        handleDomainChange(domain);
    }
});
const TRACKING_KEY = 'trackingState';


let currentDomain = null;
let startTime = null;

//restore state whenever the service worker wakes up
loadTrackingState();

function saveTrackingState() {
    chrome.storage.local.set({
        [TRACKING_KEY]: {
            currentDomain: currentDomain,
            startTime: startTime
        }
    });
}
function loadTrackingState() {
    chrome.storage.local.get([TRACKING_KEY], function(result) {
        const state = result[TRACKING_KEY];

        if (!state || !state.currentDomain || !state.startTime) {
            return;
        }

        const now = Date.now();
        const elapsedSeconds = Math.max(0, Math.floor((now - state.startTime) / 1000));

        if (elapsedSeconds > 0) {
            updateDomainTime(state.currentDomain, elapsedSeconds);
        }

        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            if (tabs && tabs[0] && tabs[0].url) {
                const activeDomain = getDomain(tabs[0].url);

                if (activeDomain) {
                    currentDomain = activeDomain;
                    startTime = Date.now();
                    saveTrackingState();
                    console.log('[STATE REFRESHED ON WAKEUP]', currentDomain);
                    return;
                }
            }

            currentDomain = null;
            startTime = null;
            saveTrackingState();
        });
    });
}


// function handles saving data to storage when the user switches tabs
function updateDomainTime(domain, elapsedSeconds) {
    if (!domain || elapsedSeconds <= 0) return;
    //Fetch current stored data
    chrome.storage.local.get([domain], function(result) {
        // If domain has existing time, add to it and if not start at 0
        let existingTime = result[domain] || 0;
        let newTime = existingTime + elapsedSeconds;

        //save new or updated time back to storage
        chrome.storage.local.set({ [domain]: newTime}, function() {
            console.log(`Updated ${domain}: +${elapsedSeconds}s (Total: ${newTime}s)`);
        });
    });
}

//this function handles the logic when a tab is switched or updated
function handleDomainChange(newDomain) {
    const now = Date.now();
    // if already tracking site, compute time spent and store it
    if (currentDomain && startTime) {
        const elapsedSeconds = Math.max(0, Math.floor((now - startTime) / 1000));
        if (elapsedSeconds > 0) {
            updateDomainTime(currentDomain, elapsedSeconds);
        }
    }

    //Update state for new domain
    currentDomain = newDomain;
    startTime = now;
    saveTrackingState(); // Save the new state to storage   
    console.log(`[STATE UPDATE] Now tracking: ${currentDomain} starting at ${new Date(startTime).toLocaleTimeString()}`);
}

// detect when user steps away or lock screen
chrome.idle.onStateChanged.addListener(function(newState) {
    if (newState === 'idle' || newState === 'locked') {
        const now = Date.now();

        if (currentDomain && startTime) {
            const elapsedSeconds = Math.max(0, Math.floor((now - startTime) / 1000));

            if (elapsedSeconds > 0) {
                updateDomainTime(currentDomain, elapsedSeconds);
            }
        }

        currentDomain = null;
        startTime = null;
        saveTrackingState();

        console.log('[IDLE] Paused tracking due to user inactivity.');
    } else if (newState === 'active') {
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            if (tabs && tabs[0] && tabs[0].url) {
                const activeDomain = getDomain(tabs[0].url);

                if (activeDomain) {
                    currentDomain = activeDomain;
                    startTime = Date.now();
                    saveTrackingState();
                    console.log('[ACTIVE] Resumed tracking on:', currentDomain);
                }
            }
        });
    }
});

//add listener for reset state message from popup.js
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === 'resetState') {
        //reset in memory state variables
        currentDomain = null;
        startTime = null;

        //clear storage and reset tracking state
        chrome.storage.local.set({
            trackingState: {
                currentDomain: null,
                startTime: null
            }
        }, () => {
            sendResponse({ ok: true });
        });

        return true;
    }
});