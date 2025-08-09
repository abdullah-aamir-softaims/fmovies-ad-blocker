// Background service worker
let blockedDomains = [
    'casino', 'bet', 'poker', 'slots', 'gambling', 'lottery', 
    'advertisement', 'ads', 'promo', 'offer', 'deal', 'bonus',
    'popup', 'pop-up', 'redirect', 'track', 'click', 'affiliate'
];

let isGloballyEnabled = true;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateBadge') {
        // Update the extension badge with blocked popup count
        chrome.action.setBadgeText({
            text: request.count > 0 ? request.count.toString() : '',
            tabId: sender.tab.id
        });
        chrome.action.setBadgeBackgroundColor({
            color: '#FF0000'
        });
    } else if (request.action === 'getEnabled') {
        sendResponse({ enabled: isGloballyEnabled });
    } else if (request.action === 'setEnabled') {
        isGloballyEnabled = request.enabled;
    }
});

// More selective tab blocking
chrome.tabs.onCreated.addListener((tab) => {
    if (!isGloballyEnabled) return;
    
    if (tab.url && tab.openerTabId) {
        // Get the opener tab to check if it's from fmovies
        chrome.tabs.get(tab.openerTabId, (openerTab) => {
            if (chrome.runtime.lastError) return;
            
            if (openerTab.url && openerTab.url.includes('fmovies')) {
                // Only block clearly malicious URLs, be very selective
                const isMaliciousUrl = tab.url && (
                    tab.url.includes('casino') || tab.url.includes('bet') || 
                    tab.url.includes('gambling') || tab.url.includes('poker') ||
                    tab.url.includes('slots')
                ) && !tab.url.includes('player') && !tab.url.includes('video') && !tab.url.includes('embed');
                
                // Only block javascript: urls or clearly malicious domains
                if (isMaliciousUrl || tab.url.startsWith('javascript:')) {
                    console.log('FMovies Popup Blocker: Blocking suspicious new tab:', tab.url);
                    chrome.tabs.remove(tab.id);
                    
                    // Update badge
                    chrome.action.setBadgeText({
                        text: '+1',
                        tabId: tab.openerTabId
                    });
                    chrome.action.setBadgeBackgroundColor({
                        color: '#FF0000'
                    });
                }
            }
        });
    }
});

// Block popup windows at browser level (enhanced)
chrome.webNavigation.onCreatedNavigationTarget.addListener((details) => {
    console.log('FMovies Popup Blocker: Navigation target created:', details);
    
    // If this is a popup window created from fmovies
    if (details.url && details.sourceTabId) {
        chrome.tabs.get(details.sourceTabId, (sourceTab) => {
            if (chrome.runtime.lastError) return;
            
            if (sourceTab.url && sourceTab.url.includes('fmovies')) {
                // More aggressive blocking - block almost all new navigation targets
                const shouldBlock = details.url.includes('http') || 
                                  details.url.includes('javascript:') ||
                                  details.url === 'about:blank' ||
                                  blockedDomains.some(domain => details.url.toLowerCase().includes(domain));
                
                if (shouldBlock) {
                    chrome.tabs.remove(details.tabId, () => {
                        console.log('FMovies Popup Blocker: Closed popup window via webNavigation:', details.url);
                        
                        // Update badge
                        chrome.action.getBadgeText({tabId: details.sourceTabId}, (currentBadge) => {
                            const currentCount = parseInt(currentBadge) || 0;
                            chrome.action.setBadgeText({
                                text: (currentCount + 1).toString(),
                                tabId: details.sourceTabId
                            });
                        });
                        chrome.action.setBadgeBackgroundColor({
                            color: '#FF0000'
                        });
                    });
                }
            }
        });
    }
});

// Monitor for tabs that change URL to suspicious domains
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading' && changeInfo.url) {
        // Check if tab was opened from fmovies and navigated to suspicious URL
        if (tab.openerTabId) {
            chrome.tabs.get(tab.openerTabId, (openerTab) => {
                if (chrome.runtime.lastError) return;
                
                if (openerTab.url && openerTab.url.includes('fmovies')) {
                    const suspiciousUrl = blockedDomains.some(domain => 
                        changeInfo.url.toLowerCase().includes(domain)
                    );
                    
                    if (suspiciousUrl) {
                        console.log('FMovies Popup Blocker: Blocking tab navigation to:', changeInfo.url);
                        chrome.tabs.remove(tabId);
                    }
                }
            });
        }
    }
    
    // Reset badge when fmovies tab is reloaded
    if (changeInfo.status === 'loading' && tab.url && tab.url.includes('fmovies')) {
        chrome.action.setBadgeText({
            text: '',
            tabId: tabId
        });
    }
});

console.log('FMovies Popup Blocker: Enhanced background service worker loaded');
