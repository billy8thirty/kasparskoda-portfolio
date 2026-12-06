// Shared between the terminal (client) and the root layout (server).
export const BOOT_FLAG = "ks-booted";

// Runs inline in <head> before the first paint:
// - data-booted: the boot log was already animated this session, show it at once.
// - data-start-home: the visit starts at "/", so the desktop opens with only the terminal
//   (see lib/wm.ts; CSS hides the page window until JavaScript takes over).
export const BOOT_HEAD_SCRIPT = `(function(){var h=document.documentElement;try{if(sessionStorage.getItem("${BOOT_FLAG}"))h.setAttribute("data-booted","")}catch(e){}if(location.pathname==="/")h.setAttribute("data-start-home","")})()`;
