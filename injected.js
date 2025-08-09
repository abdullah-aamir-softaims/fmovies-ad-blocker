// Injected script that runs in the page context
(function() {
    'use strict';
    
    console.log('FMovies Popup Blocker: Injected script loaded');
    
    // Create a more convincing fake window object
    function createFakeWindow() {
        return {
            focus: function() { console.log('Fake window focus called'); },
            blur: function() { console.log('Fake window blur called'); },
            close: function() { console.log('Fake window close called'); },
            closed: false,
            location: { 
                href: 'about:blank',
                assign: function() {},
                replace: function() {}
            },
            document: { 
                write: function() {}, 
                writeln: function() {},
                open: function() {},
                close: function() {}
            },
            postMessage: function() {},
            addEventListener: function() {},
            removeEventListener: function() {},
            dispatchEvent: function() {},
            setTimeout: function() { return 0; },
            setInterval: function() { return 0; },
            clearTimeout: function() {},
            clearInterval: function() {}
        };
    }
    
    // Override window.open at the page level (more selective)
    const originalOpen = window.open;
    window.open = function(url, name, features) {
        // Allow video player related window opens
        if (url && (url.includes('player') || url.includes('video') || url.includes('embed'))) {
            console.log('FMovies Popup Blocker: Allowing video player window.open', arguments);
            return originalOpen.apply(window, arguments);
        }
        
        // Allow blank windows that might be for video players
        if (!url || url === '' || url === 'about:blank') {
            // Check if this might be a video player popup by examining the call stack
            const stack = new Error().stack;
            if (stack && (stack.includes('player') || stack.includes('video'))) {
                console.log('FMovies Popup Blocker: Allowing potential video player blank window');
                return originalOpen.apply(window, arguments);
            }
        }
        
        console.log('FMovies Popup Blocker: Page-level window.open blocked', arguments);
        
        // Block suspicious popups
        return createFakeWindow();
    };
    
    // Block all forms of window opening
    Object.defineProperty(window, 'open', {
        value: window.open,
        writable: false,
        configurable: false
    });
    
    // Override showModalDialog completely
    window.showModalDialog = function() {
        console.log('FMovies Popup Blocker: showModalDialog blocked');
        return null;
    };
    
    // Block createPopup if it exists (IE legacy)
    if (window.createPopup) {
        window.createPopup = function() {
            console.log('FMovies Popup Blocker: createPopup blocked');
            return null;
        };
    }
    
    // Block alert, confirm, and prompt dialogs if they're used for popup-like behavior
    const originalAlert = window.alert;
    const originalConfirm = window.confirm;
    const originalPrompt = window.prompt;
    
    window.alert = function(message) {
        if (message && (message.includes('popup') || message.includes('advertisement') || 
                       message.includes('click here') || message.includes('casino'))) {
            console.log('FMovies Popup Blocker: Blocked suspicious alert');
            return;
        }
        return originalAlert.call(window, message);
    };
    
    window.confirm = function(message) {
        if (message && (message.includes('popup') || message.includes('advertisement') || 
                       message.includes('click here') || message.includes('casino'))) {
            console.log('FMovies Popup Blocker: Blocked suspicious confirm');
            return false;
        }
        return originalConfirm.call(window, message);
    };
    
    window.prompt = function(message) {
        if (message && (message.includes('popup') || message.includes('advertisement') || 
                       message.includes('click here') || message.includes('casino'))) {
            console.log('FMovies Popup Blocker: Blocked suspicious prompt');
            return null;
        }
        return originalPrompt.call(window, message);
    };
    
    // Block setTimeout/setInterval that might create popups
    const originalSetTimeout = window.setTimeout;
    const originalSetInterval = window.setInterval;
    
    window.setTimeout = function(callback, delay) {
        if (typeof callback === 'function' || typeof callback === 'string') {
            const callbackStr = callback.toString();
            if (callbackStr.includes('window.open') || callbackStr.includes('popup') || 
                callbackStr.includes('advertisement')) {
                console.log('FMovies Popup Blocker: Blocked setTimeout with popup code');
                return 0;
            }
        }
        return originalSetTimeout.apply(window, arguments);
    };
    
    window.setInterval = function(callback, delay) {
        if (typeof callback === 'function' || typeof callback === 'string') {
            const callbackStr = callback.toString();
            if (callbackStr.includes('window.open') || callbackStr.includes('popup') || 
                callbackStr.includes('advertisement')) {
                console.log('FMovies Popup Blocker: Blocked setInterval with popup code');
                return 0;
            }
        }
        return originalSetInterval.apply(window, arguments);
    };
    
    // Block eval that might execute popup code
    const originalEval = window.eval;
    window.eval = function(code) {
        if (typeof code === 'string' && (code.includes('window.open') || 
                                        code.includes('popup') || 
                                        code.includes('advertisement'))) {
            console.log('FMovies Popup Blocker: Blocked eval with popup code');
            return null;
        }
        return originalEval.call(window, code);
    };
    
    // Prevent focus/blur events that trigger popups
    const originalFocus = window.focus;
    const originalBlur = window.blur;
    
    window.focus = function() {
        console.log('FMovies Popup Blocker: Intercepted window.focus()');
        // Only allow focus if it's not part of a popup sequence
        const stack = new Error().stack;
        if (stack && !stack.includes('window.open')) {
            return originalFocus.call(window);
        }
    };
    
    window.blur = function() {
        console.log('FMovies Popup Blocker: Intercepted window.blur()');
        // Block blur that might be used to trigger popups
        return;
    };
    
    // Override history manipulation that might open popups
    const originalPushState = History.prototype.pushState;
    const originalReplaceState = History.prototype.replaceState;
    
    History.prototype.pushState = function(state, title, url) {
        if (url && (url.includes('popup') || url.includes('ad'))) {
            console.log('FMovies Popup Blocker: Blocked pushState with popup URL');
            return;
        }
        return originalPushState.call(this, state, title, url);
    };
    
    History.prototype.replaceState = function(state, title, url) {
        if (url && (url.includes('popup') || url.includes('ad'))) {
            console.log('FMovies Popup Blocker: Blocked replaceState with popup URL');
            return;
        }
        return originalReplaceState.call(this, state, title, url);
    };
    
    // Block all navigation attempts that might be popups
    const originalAssign = Location.prototype.assign;
    const originalReplace = Location.prototype.replace;
    
    Location.prototype.assign = function(url) {
        if (url && (url.includes('casino') || url.includes('bet') || 
                   url.includes('ad') || url.includes('popup') ||
                   url.includes('promo') || url.includes('track'))) {
            console.log('FMovies Popup Blocker: Blocked location.assign to:', url);
            return;
        }
        return originalAssign.call(this, url);
    };
    
    Location.prototype.replace = function(url) {
        if (url && (url.includes('casino') || url.includes('bet') || 
                   url.includes('ad') || url.includes('popup') ||
                   url.includes('promo') || url.includes('track'))) {
            console.log('FMovies Popup Blocker: Blocked location.replace to:', url);
            return;
        }
        return originalReplace.call(this, url);
    };
    
    // Block href changes that might open popups
    const originalHrefSetter = Object.getOwnPropertyDescriptor(Location.prototype, 'href').set;
    Object.defineProperty(Location.prototype, 'href', {
        set: function(url) {
            if (url && (url.includes('casino') || url.includes('bet') || 
                       url.includes('ad') || url.includes('popup') ||
                       url.includes('promo') || url.includes('track'))) {
                console.log('FMovies Popup Blocker: Blocked href change to:', url);
                return;
            }
            return originalHrefSetter.call(this, url);
        },
        get: function() {
            return originalHrefSetter.call(this);
        }
    });
    
    // Intercept and block suspicious form submissions
    const originalSubmit = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function() {
        const action = this.action || '';
        const target = this.target || '';
        
        if (target === '_blank' || action.includes('popup') || 
            action.includes('ad') || action.includes('casino')) {
            console.log('FMovies Popup Blocker: Blocked form submission');
            return;
        }
        return originalSubmit.call(this);
    };
    
    console.log('FMovies Popup Blocker: Enhanced page-level blocking active');
})();
