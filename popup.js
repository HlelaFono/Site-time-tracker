document.addEventListener('DOMContentLoaded', function() {
    const siteList = document.getElementById('site-list');

    chrome.storage.local.get(null, function(data) {

        siteList.innerHTML = ''; // Clear the list before populating

        const domains = Object.keys(data).filter(key => key !== 'trackingState'); // Exclude the tracking state key

        if (domains.length === 0) {
            siteList.innerHTML = '<li class="empty-state">No tracking data recorded yet.</li>';
            return;
        }

        domains.sort((a, b) => data[b] - data[a]); // Sort domains by highest time spent

        domains.forEach(function(domain) {
            const totalSeconds = data[domain];
            const formattedTime = formatTime(totalSeconds);

            const li = document.createElement('li');
            li.innerHTML = `
                <span class="domain">${domain}</span>
                <span class="time">${formattedTime}</span>
            `;
            siteList.appendChild(li);
        });
    });
});

function formatTime(seconds) {
    if (seconds < 60) {
        return `${seconds}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes < 60) {
        return `${minutes}m ${remainingSeconds}s`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m ${remainingSeconds}s`;
}
