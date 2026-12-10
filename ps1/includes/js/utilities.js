// Shared functions used by both index.html and exploit.html.

function sleep(ms) {
    ms = ms || 0;
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// Taken from Feyzee61's ps4jb
// Pass isModule=true only for ES module scripts (.mjs).
function getScript(source, isModule, devMode) {
    return new Promise(function (resolve, reject) {
        var gs = document.createElement('script');
        gs.src = source;
        gs.type = isModule ? 'module' : 'text/javascript';
        gs.async = false;
        gs.onload = function () { resolve(); };
        gs.onerror = function () { reject(new Error('Script load failed: ' + source)); };
        document.body.appendChild(gs);
        if (devMode) log('[Debug] Script loaded as ' + gs.type + '; ' + source, "grey");
    });
}

// Taken from Feyzee61's ps4jb
// Loads a script and waits for it to signal readiness via window.script_loaded.
// The BadHoist exploit sets window.script_loaded = 1 when it is ready.
function loadScript(script_js, isModule, devMode) {
    window.script_loaded = 0;
    return getScript(script_js, isModule, devMode).then(function () {
        return new Promise(function (resolve) {
            function waitForLoad() {
                if (window.script_loaded >= 1) {
                    resolve();
                } else {
                    setTimeout(waitForLoad, 50);
                }
            }
            waitForLoad();
        });
    });
}

function isHttps() {
    return window.location.protocol === 'https:';
}

// Works in both index.html and exploit.html
function log(message, color, consoleEl) {
    var consoleEl = consoleEl ? consoleEl : ui.consoleElement;
    var consoleEl = (typeof ui !== 'undefined' && ui.consoleElement)
        ? ui.consoleElement
        : document.getElementById('console');

    if (typeof user !== 'undefined' && user.clearLog && consoleEl) {
        consoleEl.textContent = '';
        user.clearLog = false;
    }
    if (!consoleEl) return;

    var span = document.createElement('span');
    // break text into a new line to keep it visible
    span.style.whiteSpace = "pre-wrap";
    span.textContent = message + '\n';
    if (color) span.style.color = color;
    consoleEl.appendChild(span);
}

function getReloadAfterJbValue() {
    return storage.getBoolean('reloadAfterJb', reloadAfterJb);
}

/**
 * Increment jailbreak attempt/success counters in storage and update the UI.
 * @param {boolean} attempt   - true when a new jailbreak attempt starts.
 * @param {boolean} isSuccess - true when the jailbreak succeeds.
 * Passing both false refreshes the UI display without changing stored counts.
 */
function updateJbStats(attempt, isSuccess, revert) {
    var total = storage.getNumber('jbTotal', 0);
    var success = storage.getNumber('jbSuccess', 0);

    if (revert) {
        total--;
        storage.set('jbTotal', total);
        return;
    }

    if (attempt) {
        total++;
        storage.set('jbTotal', total);
    }
    if (isSuccess) {
        success++;
        storage.set('jbSuccess', success);
    }

    if (typeof ui !== 'undefined' && ui.successRateText && window.lang) {
        var rate = total > 0 ? ((success / total) * 100).toFixed(0) : '0';
        var displayRate = total > 0 ? rate + '%' : '-';
        ui.successRateText.textContent =
            (window.lang.successRate || 'Success Rate: ') + displayRate + ' (' + success + '/' + total + ')';
    }
}

/* ps1: big on-screen confirmation after a successful jailbreak.
   Text only - nothing here closes, kills or reloads anything. */
function showJbDoneBanner() {
    if (document.getElementById('jb-done-banner')) return;

    var style = document.createElement('style');
    style.type = 'text/css';
    style.appendChild(document.createTextNode(
        '#jb-done-banner{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;' +
        'display:-webkit-box;display:-webkit-flex;display:flex;' +
        '-webkit-box-orient:vertical;-webkit-box-direction:normal;-webkit-flex-direction:column;flex-direction:column;' +
        '-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;' +
        '-webkit-align-items:center;align-items:center;text-align:center;padding:4vmin;' +
        'background-color:#05030c;background-image:radial-gradient(circle at 50% 40%, rgba(0,240,255,.18), rgba(5,3,12,.99) 62%);' +
        "font-family:'Cyber Display',Orbitron,sans-serif;direction:rtl;" +
        '-webkit-animation:jbDoneIn .35s ease-out;animation:jbDoneIn .35s ease-out}' +
        '.jb-done-mark{width:13vmin;height:13vmin;border:0.8vmin solid #2ee59d;border-radius:50%;color:#2ee59d;' +
        'display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;' +
        '-webkit-justify-content:center;justify-content:center;font-size:8vmin;line-height:1;' +
        '-webkit-box-shadow:0 0 5vmin rgba(46,229,157,.55);box-shadow:0 0 5vmin rgba(46,229,157,.55);margin-bottom:3.2vmin}' +
        '.jb-done-title{font-size:11.5vmin;font-weight:900;line-height:1.15;color:#fff;' +
        'text-shadow:0 0 2.4vmin rgba(0,240,255,.70),0 0 7vmin rgba(255,0,190,.35);margin-bottom:2.6vmin}' +
        '.jb-done-sub{font-size:7.2vmin;font-weight:700;color:#8ff4ff;text-shadow:0 0 2.4vmin rgba(0,240,255,.8)}' +
        '.jb-done-ps{display:inline-block;vertical-align:middle;border:0.5vmin solid #8ff4ff;border-radius:1.4vmin;padding:0 1.8vmin;' +
        'margin:0 0.8vmin;color:#fff;text-shadow:0 0 2vmin rgba(0,240,255,.9)}' +
        '@-webkit-keyframes jbDoneIn{from{opacity:0}to{opacity:1}}@keyframes jbDoneIn{from{opacity:0}to{opacity:1}}'
    ));
    (document.head || document.documentElement).appendChild(style);

    var box = document.createElement('div');
    box.id = 'jb-done-banner';
    box.setAttribute('role', 'status');
    box.setAttribute('dir', 'rtl');

    var mark = document.createElement('div');
    mark.className = 'jb-done-mark';
    mark.textContent = '\u2713';

    var title = document.createElement('div');
    title.className = 'jb-done-title';
    title.textContent = 'تم الجيلبريك';

    var sub = document.createElement('div');
    sub.className = 'jb-done-sub';
    sub.appendChild(document.createTextNode('دوس زرار '));
    var ps = document.createElement('span');
    ps.className = 'jb-done-ps';
    ps.textContent = 'PS';
    sub.appendChild(ps);

    box.appendChild(mark);
    box.appendChild(title);
    box.appendChild(sub);
    (document.body || document.documentElement).appendChild(box);
}

// Called by exploit implementations after a successful jailbreak.
function jailbreakSuccess(statusMessage) {
    var isBinLoader = storage.session.getBoolean('binloader', false);
    if (storage.session.getBoolean('jailbreakNow', true)) {
        storage.session.remove('jailbreakNow');
    }
    storage.session.remove('autoJbRetry');
    storage.session.remove('payload_path');
    storage.session.remove('binloader');

    updateJbStats(0, 1);

    /* ps1: no auto reload after success - it would wipe the done banner before it can be read.
       The reload setting in the popup is ignored here on purpose. */

    showJbDoneBanner();

    if (typeof ui !== 'undefined' && ui.exploitState) {
        ui.exploitState.textContent = statusMessage
            || (window.lang && window.lang.jailbreakSuccess)
            || 'Jailbreak successful!';
    } else {
        var stateEl = document.getElementById('state');
        if (stateEl && statusMessage) {
            stateEl.textContent = statusMessage;
        }
    }
}

function isLocalIP(ip) {
    if (ip === 'localhost' || ip === '::1' || ip === '::ffff:127.0.0.1') {
        return true;
    }
    return /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(ip);
}

/**
 * Sets the .hidden class to an element.
 * @param {string} id   - the element ID to hide/show
 * @param {boolean} show - true to show, false to hide. otherwise toggle.
 */
function toggleVisibility(id, show) {
    var el = document.getElementById(id);
    if (!el) return;

    if (show === undefined) {
        el.classList.toggle('hidden');
    } else if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}