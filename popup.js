// Popup script for the extension interface
document.addEventListener('DOMContentLoaded', function() {
    const toggleSwitch = document.getElementById('toggleSwitch');
    const blockedCountElement = document.getElementById('blockedCount');
    const sessionTotalElement = document.getElementById('sessionTotal');
    const statusElement = document.getElementById('status');
    const clearStatsButton = document.getElementById('clearStats');
    
    let isEnabled = true;
    let sessionTotal = 0;
    let currentTabBlockedCount = 0;
    
    // Load saved settings
    chrome.storage.local.get(['isEnabled', 'sessionTotal'], function(result) {
        isEnabled = result.isEnabled !== false; // Default to true
        sessionTotal = result.sessionTotal || 0;
        
        updateUI();
    });
    
    // Get current tab's blocked count from badge
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs[0]) {
            chrome.action.getBadgeText({tabId: tabs[0].id}, function(badgeText) {
                if (badgeText && !isNaN(parseInt(badgeText))) {
                    currentTabBlockedCount = parseInt(badgeText);
                } else if (badgeText === '+1') {
                    currentTabBlockedCount = 1;
                }
                blockedCountElement.textContent = currentTabBlockedCount;
            });
        }
    });
    
    // Toggle switch functionality
    toggleSwitch.addEventListener('click', function() {
        isEnabled = !isEnabled;
        chrome.storage.local.set({isEnabled: isEnabled});
        updateUI();
        
        // Send message to background script
        chrome.runtime.sendMessage({
            action: 'setEnabled',
            enabled: isEnabled
        });
        
        // Send message to content script on current tab
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, {
                    action: 'toggleBlocking',
                    enabled: isEnabled
                }).catch(() => {
                    // Ignore errors if content script isn't loaded
                });
            }
        });
    });
    
    // Clear statistics
    clearStatsButton.addEventListener('click', function() {
        sessionTotal = 0;
        currentTabBlockedCount = 0;
        
        chrome.storage.local.set({sessionTotal: 0});
        
        // Clear badge
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs[0]) {
                chrome.action.setBadgeText({
                    text: '',
                    tabId: tabs[0].id
                });
            }
        });
        
        updateUI();
    });
    
    // Update UI elements
    function updateUI() {
        sessionTotalElement.textContent = sessionTotal;
        blockedCountElement.textContent = currentTabBlockedCount;
        
        if (isEnabled) {
            toggleSwitch.classList.add('active');
            statusElement.className = 'status active';
            statusElement.innerHTML = '✅ Protection Active';
        } else {
            toggleSwitch.classList.remove('active');
            statusElement.className = 'status inactive';
            statusElement.innerHTML = '❌ Protection Disabled';
        }
    }
    
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
        if (request.action === 'updatePopupStats') {
            currentTabBlockedCount = request.tabCount || 0;
            sessionTotal = request.sessionTotal || 0;
            updateUI();
        }
    });
    
    // Check if we're on a fmovies page
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs[0] && tabs[0].url) {
            if (!tabs[0].url.includes('fmovies')) {
                const warning = document.createElement('div');
                warning.style.cssText = `
                    background: #fff3cd;
                    color: #856404;
                    padding: 10px;
                    border-radius: 6px;
                    margin-top: 10px;
                    font-size: 12px;
                    text-align: center;
                    border: 1px solid #ffeaa7;
                `;
                warning.innerHTML = '⚠️ This extension works best on FMovies sites';
                document.body.appendChild(warning);
            }
        }
    });
});
