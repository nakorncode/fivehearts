// The relay content script (world ISOLATED): passes the page's requests to the service worker and the replies back.

import { installRelay } from "./sync-protocol.ts";

installRelay(window, (request) => chrome.runtime.sendMessage(request));
