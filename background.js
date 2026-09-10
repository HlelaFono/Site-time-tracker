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
    if (changeInfo.status === 'complete' && tab.url) {
        const domain = getDomain(tab.url);
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs.length > 0 && tabs[0].id === tabId) {
            handleDomainChange(domain);
        }
    });
    }
});

let currentDomain = null;
let startTime = null;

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
        const elapsedSeconds = Math.floor((now - startTime) / 1000);
        updateDomainTime(currentDomain, elapsedSeconds);
    }

    //Update state for new domain
    currentDomain = newDomain;
    startTime = now;
    console.log(`[STATE UPDATE] Now tracking: ${currentDomain} starting at ${new Date(startTime).toLocaleTimeString()}`);
}