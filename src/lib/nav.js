export function navigate(path) {
  window.location.hash = path;
}

export function openAudienceWindow() {
  const url = `${window.location.origin}${window.location.pathname}#/audience`;
  const win = window.open(url, 'gdgoc-gameshow-audience', 'popup,width=1280,height=720');
  win?.focus();
  return win;
}
