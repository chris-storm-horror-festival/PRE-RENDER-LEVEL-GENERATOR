// Separate-window entry for the Low-Poly Building Generator.
(() => {
  if (document.getElementById('secretTalesBuildingLabButton')) return;
  const button = document.createElement('button');
  button.id = 'secretTalesBuildingLabButton';
  button.type = 'button';
  button.textContent = '▧ LOW-POLY GEBÄUDE';
  button.title = 'Separaten Low-Poly-Gebäudegenerator öffnen';
  button.style.cssText = [
    'appearance:none',
    'border:1px solid #a6d574',
    'background:#a6d574',
    'color:#172014',
    'font:800 10px/1.2 system-ui,sans-serif',
    'letter-spacing:.5px',
    'padding:9px 11px',
    'border-radius:4px',
    'cursor:pointer',
    'white-space:nowrap',
    'margin-left:8px',
    'flex:0 0 auto',
    'box-shadow:0 2px 8px #0005'
  ].join(';');
  button.addEventListener('mouseenter', () => { button.style.background = '#b7e183'; });
  button.addEventListener('mouseleave', () => { button.style.background = '#a6d574'; });
  button.addEventListener('click', () => {
    const target = window.__SECRET_TALES_BUILDING_LAB_URL;
    if (!target) {
      setStatus('Gebäudegenerator-URL fehlt. Bitte Seite neu laden.');
      return;
    }
    const opened = window.open(target, 'SecretTalesBuildingLab', 'popup=yes,width=1500,height=1000,resizable=yes,scrollbars=yes');
    if (opened) { try { opened.opener = null; } catch (_) {} }
    else setStatus('Safari hat das neue Fenster blockiert. Bitte Pop-ups für diese GitHub-Pages-Seite erlauben.');
  });
  const slot = document.querySelector('.topbar-actions,.header-actions,.toolbar-actions,.top-actions,.header-controls');
  const header = slot || document.querySelector('header');
  if (header) header.appendChild(button);
  else {
    button.style.cssText += ';position:fixed;top:82px;right:18px;z-index:999999';
    document.body.appendChild(button);
  }
  const responsive = document.createElement('style');
  responsive.textContent = '@media(max-width:700px){#secretTalesBuildingLabButton{font-size:8px!important;padding:8px 7px!important;margin-left:4px!important}}';
  document.head.appendChild(responsive);
})();