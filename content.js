// Content script that runs on fmovies.co pages
(function() {
    'use strict';
    
    console.log('FMovies Popup Blocker: Content script loaded');
    
    // Track blocked popups
    let blockedPopups = 0;
    let isEnabled = true;
    
    // Listen for toggle messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'toggleBlocking') {
            isEnabled = request.enabled;
            console.log('FMovies Popup Blocker: Blocking', isEnabled ? 'enabled' : 'disabled');
        }
    });
    
    // More selective window.open blocking
    const originalOpen = window.open;
    window.open = function(...args) {
        if (!isEnabled) {
            return originalOpen.apply(window, args);
        }
        
        const url = args[0];
        
        // Allow video player related opens
        if (url && (url.includes('player') || url.includes('video') || url.includes('embed'))) {
            console.log('FMovies Popup Blocker: Allowing video player window.open', args);
            return originalOpen.apply(window, args);
        }
        
        // Allow about:blank that might be for legitimate video players
        if (!url || url === '' || url === 'about:blank') {
            // Check the context - if called from video player code, allow it
            const stack = new Error().stack;
            if (stack && (stack.includes('player') || stack.includes('video') || stack.includes('embed'))) {
                console.log('FMovies Popup Blocker: Allowing potential video player window');
                return originalOpen.apply(window, args);
            }
        }
        
        console.log('FMovies Popup Blocker: Blocked window.open() call', args);
        blockedPopups++;
        updateBadge();
        // Return a fake window object to prevent errors
        return {
            focus: () => {},
            blur: () => {},
            close: () => {},
            closed: false,
            location: { href: 'about:blank' },
            document: { write: () => {}, writeln: () => {} },
            postMessage: () => {},
            addEventListener: () => {},
            removeEventListener: () => {}
        };
    };
    
    // Override window.open in all frames
    try {
        if (window.frames) {
            for (let i = 0; i < window.frames.length; i++) {
                try {
                    window.frames[i].open = window.open;
                } catch (e) {
                    // Cross-origin frame, ignore
                }
            }
        }
    } catch (e) {
        // Ignore errors
    }
    
    // Block document.write that might create popups
    const originalWrite = document.write;
    document.write = function(content) {
        if (content && (content.includes('window.open') || content.includes('popup') || content.includes('advertisement'))) {
            console.log('FMovies Popup Blocker: Blocked document.write with popup content');
            blockedPopups++;
            updateBadge();
            return;
        }
        return originalWrite.call(document, content);
    };
    
    // Override addEventListener to block popup events
    const originalAddEventListener = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, listener, options) {
        // Block common popup trigger events on suspicious elements
        if ((type === 'click' || type === 'mousedown' || type === 'mouseup') && 
            typeof listener === 'function' && 
            listener.toString().includes('window.open')) {
            console.log('FMovies Popup Blocker: Blocked popup event listener');
            blockedPopups++;
            updateBadge();
            return;
        }
        return originalAddEventListener.call(this, type, listener, options);
    };
    
    // Block all click events that might trigger popups
    document.addEventListener('click', function(e) {
        if (!isEnabled) return;
        
        const target = e.target;
        
        // Don't block clicks on video players or media elements
        if (target) {
            const tagName = target.tagName.toLowerCase();
            const className = target.className || '';
            const id = target.id || '';
            const parentElement = target.parentElement;
            
            // Allow video player interactions - be more permissive
            if (tagName === 'video' || tagName === 'audio' || tagName === 'source' ||
                className.includes('player') || className.includes('video') || className.includes('play') ||
                id.includes('player') || id.includes('video') || id.includes('play') ||
                target.closest('video') || target.closest('audio') ||
                target.closest('[class*="player"]') || target.closest('[class*="video"]') ||
                target.closest('[class*="play"]') || target.closest('[id*="player"]') ||
                target.closest('[id*="video"]') || target.closest('[id*="play"]') ||
                target.closest('iframe[src*="player"]') || target.closest('iframe[src*="video"]') ||
                target.closest('iframe[src*="embed"]') ||
                // Allow clicks on main content areas that might contain video players
                target.closest('.content') || target.closest('#content') ||
                target.closest('.main') || target.closest('#main') ||
                // Allow play buttons and video controls
                target.getAttribute('aria-label')?.includes('play') ||
                target.title?.includes('play') ||
                // Don't block if parent has video-related attributes
                (parentElement && (
                    parentElement.className.includes('player') ||
                    parentElement.className.includes('video') ||
                    parentElement.className.includes('play') ||
                    parentElement.id.includes('player') ||
                    parentElement.id.includes('video') ||
                    parentElement.id.includes('play')
                ))) {
                return; // Allow all video-related clicks
            }
            
            const href = target.href || target.getAttribute('href') || '';
            const onclick = target.onclick || target.getAttribute('onclick') || '';
            
            // Only block clearly suspicious elements with very specific criteria
            const isSuspicious = (
                href && (
                    href.includes('casino') || href.includes('bet') || href.includes('gambling') ||
                    href.includes('poker') || href.includes('slots') ||
                    (href.includes('popup') && !href.includes('player')) ||
                    (href.includes('ad') && !href.includes('headspace') && !href.includes('heads'))
                ) ||
                (onclick && onclick.includes('window.open') && 
                 !onclick.includes('player') && !onclick.includes('video')) ||
                (className.includes('popup') && !className.includes('player')) ||
                (id.includes('popup') && !id.includes('player')) ||
                (target.target === '_blank' && href && 
                 (href.includes('casino') || href.includes('bet') || href.includes('gambling')))
            );
            
            if (isSuspicious) {
                console.log('FMovies Popup Blocker: Blocked suspicious click', target);
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                blockedPopups++;
                updateBadge();
                return false;
            }
        }
    }, true);
    
    // Block mousedown events (often used to trigger popups)
    document.addEventListener('mousedown', function(e) {
        if (!isEnabled) return;
        
        if (e.button === 0 || e.button === 1) { // Left or middle click
            const target = e.target;
            if (target && target.tagName === 'A') {
                // Don't block video player or media-related links
                const className = target.className || '';
                const id = target.id || '';
                if (className.includes('player') || className.includes('video') ||
                    id.includes('player') || id.includes('video') ||
                    target.closest('[class*="player"]') || target.closest('[class*="video"]')) {
                    return; // Allow video-related links
                }
                
                const href = target.href || '';
                if (href && target.target === '_blank') {
                    // Only block clearly suspicious links
                    if (href.includes('casino') || href.includes('bet') || 
                        href.includes('gambling') || href.includes('popup') ||
                        href.includes('promo') || href.includes('offer') ||
                        href.match(/\.(tk|ml|ga|cf)\//) ||
                        href.includes('redirect') || href.includes('track')) {
                        
                        console.log('FMovies Popup Blocker: Blocked mousedown popup link', href);
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        blockedPopups++;
                        updateBadge();
                        return false;
                    }
                }
            }
        }
    }, true);
    
    // Block new tab/window creation through various methods
    const originalCreateElement = document.createElement;
    document.createElement = function(tagName) {
        const element = originalCreateElement.call(document, tagName);
        
        if (tagName.toLowerCase() === 'a') {
            // Monitor anchor elements for popup behavior
            const originalSetAttribute = element.setAttribute;
            element.setAttribute = function(name, value) {
                if (name === 'target' && value === '_blank') {
                    // Check if this looks like a popup link
                    const href = element.href || element.getAttribute('href');
                    if (href && (href.includes('popup') || href.includes('ad') || 
                               href.includes('promo') || href.includes('offer'))) {
                        console.log('FMovies Popup Blocker: Blocked popup link creation');
                        blockedPopups++;
                        updateBadge();
                        return; // Don't set target="_blank"
                    }
                }
                return originalSetAttribute.call(element, name, value);
            };
        }
        
        return element;
    };
    
    // Inject script to override window.open at page level
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = function() {
        this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
    
    // Remove common popup overlay elements
    function removePopupOverlays() {
        if (!isEnabled) return;
        
        const selectors = [
            '[class*="popup"]:not([class*="player"]):not([class*="video"])',
            '[class*="overlay"]:not([class*="player"]):not([class*="video"])',
            '[class*="modal"]:not([class*="player"]):not([class*="video"])',
            '[class*="advertisement"]',
            '[class*="ad-"]:not([class*="player"]):not([class*="video"])',
            '[id*="popup"]:not([id*="player"]):not([id*="video"])',
            '[id*="overlay"]:not([id*="player"]):not([id*="video"])',
            '[id*="modal"]:not([id*="player"]):not([id*="video"])',
            '[id*="advertisement"]',
            '[id*="ad-"]:not([id*="player"]):not([id*="video"])',
            '.fancybox-overlay',
            '.fancybox-wrap',
            '.colorbox-overlay',
            '.ui-widget-overlay'
        ];
        
        selectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                // Don't remove video player elements
                if (el.closest('[class*="player"]') || el.closest('[class*="video"]') || 
                    el.closest('video') || el.closest('[id*="player"]') || el.closest('[id*="video"]')) {
                    return; // Skip video-related elements
                }
                
                // Check if element looks like a popup
                const style = window.getComputedStyle(el);
                if (style.position === 'fixed' || style.position === 'absolute') {
                    if (parseInt(style.zIndex) > 1000 || style.zIndex === 'auto') {
                        el.remove();
                        console.log('FMovies Popup Blocker: Removed popup overlay element');
                        blockedPopups++;
                        updateBadge();
                    }
                }
            });
        });
    }
    
    // Block iframe popups
    function blockIframePopups() {
        if (!isEnabled) return;
        
        const iframes = document.querySelectorAll('iframe');
        iframes.forEach(iframe => {
            const src = iframe.src || iframe.getAttribute('src');
            const className = iframe.className || '';
            const id = iframe.id || '';
            
            // Don't block video player iframes
            if (className.includes('player') || className.includes('video') || 
                id.includes('player') || id.includes('video') ||
                src.includes('player') || src.includes('video') || src.includes('embed')) {
                return; // Skip video player iframes
            }
            
            if (src && (src.includes('popup') || src.includes('ad') || 
                       src.includes('promo') || src.includes('offer') ||
                       src.includes('casino') || src.includes('betting'))) {
                iframe.remove();
                console.log('FMovies Popup Blocker: Removed popup iframe');
                blockedPopups++;
                updateBadge();
            }
        });
    }
    
    // Disable right-click context menu overrides (often used for popups)
    document.addEventListener('contextmenu', function(e) {
        e.stopPropagation();
    }, true);
    
    // Block keyboard shortcuts that might trigger popups
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'n') { // Ctrl+N
            e.preventDefault();
            e.stopPropagation();
            console.log('FMovies Popup Blocker: Blocked Ctrl+N');
        }
        if (e.shiftKey && e.ctrlKey && e.key === 'N') { // Shift+Ctrl+N
            e.preventDefault();
            e.stopPropagation();
            console.log('FMovies Popup Blocker: Blocked Shift+Ctrl+N');
        }
    }, true);
    
    // Update extension badge with blocked count
    function updateBadge() {
        chrome.runtime.sendMessage({
            action: 'updateBadge',
            count: blockedPopups
        });
    }
    
    // Run cleanup functions periodically
    function runCleanup() {
        removePopupOverlays();
        blockIframePopups();
    }
    
    // Initial cleanup
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', runCleanup);
    } else {
        runCleanup();
    }
    
    // Continuous monitoring
    setInterval(runCleanup, 2000);
    
    // Observer for dynamic content (less aggressive)
    const observer = new MutationObserver(function(mutations) {
        if (!isEnabled) return;
        
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Don't remove video-related elements
                    if (node.className && (
                        node.className.includes('player') ||
                        node.className.includes('video') ||
                        node.className.includes('play')
                    )) {
                        return; // Skip video elements
                    }
                    
                    // Only check for clearly malicious popup elements
                    if (node.classList && (
                        (node.classList.toString().includes('popup') && !node.classList.toString().includes('player')) ||
                        (node.classList.toString().includes('overlay') && !node.classList.toString().includes('video')) ||
                        node.classList.toString().includes('casino') ||
                        node.classList.toString().includes('bet') ||
                        node.classList.toString().includes('gambling')
                    )) {
                        node.remove();
                        console.log('FMovies Popup Blocker: Removed dynamically added popup');
                        blockedPopups++;
                        updateBadge();
                    }
                    
                    // Check for suspicious iframes (but not video players)
                    if (node.tagName === 'IFRAME') {
                        const src = node.src || node.getAttribute('src');
                        if (src && !src.includes('player') && !src.includes('video') && !src.includes('embed')) {
                            if (src.includes('casino') || src.includes('bet') || 
                                src.includes('popup') || src.includes('ad')) {
                                node.remove();
                                console.log('FMovies Popup Blocker: Removed dynamically added popup iframe');
                                blockedPopups++;
                                updateBadge();
                            }
                        }
                    }
                }
            });
        });
    });
    
    observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
    });
    
    console.log('FMovies Popup Blocker: All blocking mechanisms active');
})();
