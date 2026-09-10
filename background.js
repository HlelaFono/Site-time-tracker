//activate when tab is switched
chrome.tabs.onActivated.addListener(function(activeInfo)  {
    chrome.tabs.get(activeInfo.tabId, function(tab) {
        if (tab && tab.url) {
            const domain = getDomain(tab.url);
            if (domain) {
            console.log("Switched to Domain:", domain);
            }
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
        if (domain) {
            console.log("Current Domain:", domain);
        }
    }
});