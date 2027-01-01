
(() => {
  'use strict';
  const header = document.querySelector('.sm-site-header');
  if (header) {
    const toggle = header.querySelector('.sm-menu-toggle');
    const nav = header.querySelector('.sm-site-nav');
    const groups = [...nav.querySelectorAll('details')];
    const compact = window.matchMedia('(max-width:1199px)');
    const closeGroups = except => groups.forEach(group => { if(group !== except) group.open = false; });
    function setMenu(open, restoreFocus = false) {
      header.classList.toggle('sm-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if(!open) closeGroups();
      if(restoreFocus && compact.matches) toggle.focus();
    }
    toggle.hidden = false;
    header.classList.add('sm-enhanced');
    toggle.addEventListener('click', () => setMenu(!header.classList.contains('sm-open')));
    groups.forEach(group => group.addEventListener('toggle', () => { if(group.open) closeGroups(group); }));
    header.addEventListener('click', event => {
      const link = event.target.closest('a');
      if(link) {
        // Return keyboard focus to the destination for in-page navigation.
        const url = new URL(link.href, location.href);
        if(url.pathname === location.pathname && url.hash) {
          let destination;
          try { destination = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch {}
          if(destination) {
            setMenu(false);
            if(!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex','-1');
            destination.focus({preventScroll:true});
          } else setMenu(false);
        } else setMenu(false);
      }
    });
    document.addEventListener('click', event => { if(!header.contains(event.target)) setMenu(false); });
    document.addEventListener('keydown', event => {
      if(event.key !== 'Escape') return;
      const openGroup = groups.find(group => group.open);
      if(openGroup) {
        openGroup.open = false;
        if(header.contains(document.activeElement)) openGroup.querySelector('summary').focus();
      } else if(header.classList.contains('sm-open')) {
        setMenu(false, header.contains(document.activeElement));
      }
    });
    compact.addEventListener('change', () => setMenu(false));
  }
  const areas = [...document.querySelectorAll('#areas details.area-card')];
  areas.forEach(area => area.addEventListener('toggle', () => {
    if(area.open) areas.forEach(other => { if(other !== area) other.open = false; });
  }));
})();
