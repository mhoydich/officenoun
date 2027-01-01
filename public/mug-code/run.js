/* a room of its own for mug.js to run in. what it prints gets passed back to the page */
console.clear = () => {}; console.log = (s) => postMessage(String(s)); importScripts("mug.js");
