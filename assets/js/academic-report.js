/* Editorial project reports: text remains real HTML; figures open at their native size. */
(() => {
  'use strict';
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  window.renderAcademicReport = (container, report, locale, projectId) => {
    const copy = value => value[locale];
    const paragraphs = (parent, values = []) => values.forEach(value => parent.append(element('p', 'report-prose', copy(value))));
    const figure = data => {
      const frame = element('figure', 'report-figure');
      const link = element('a', 'report-image-link');
      link.href = data.src;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${copy(['Open full-size image', '查看完整图片'])}: ${copy(data.caption)}`);
      const img = element('img');
      img.src = data.src;
      img.alt = copy(data.caption);
      img.loading = 'lazy';
      img.decoding = 'async';
      if (data.dimensions) {
        [img.width, img.height] = data.dimensions;
      }
      link.append(img);
      const caption = element('figcaption');
      caption.append(element('span', 'report-caption', copy(data.caption)));
      caption.append(element('span', 'report-figure-source', data.source));
      const view = element('a', 'report-view', copy(['View full size', '查看大图']));
      view.href = data.src;
      view.target = '_blank';
      view.rel = 'noopener noreferrer';
      caption.append(view);
      if (data.zoom) {
        const controls = element('div', 'report-zoom-controls');
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', copy(['Diagram magnification', '图表放大倍数']));
        const viewport = element('div', 'report-zoom-viewport');
        viewport.tabIndex = 0;
        viewport.setAttribute('role', 'region');
        viewport.setAttribute('aria-label', copy(['Scrollable diagram', '可滚动查看的图表']));
        viewport.append(link);
        img.draggable = false;
        [1, 2, 4].forEach(scale => {
          const button = element('button', 'report-zoom-button', scale === 1 ? copy(['Fit', '适应宽度']) : `${scale}×`);
          button.type = 'button';
          button.setAttribute('aria-pressed', String(scale === 1));
          button.addEventListener('click', () => {
            link.style.width = `${scale * 100}%`;
            viewport.classList.toggle('is-magnified', scale > 1);
            viewport.scrollTo(0, 0);
            [...controls.querySelectorAll('button')].forEach(other => other.setAttribute('aria-pressed', String(other === button)));
          });
          controls.append(button);
        });
        controls.append(element('span', 'report-zoom-help', copy(['Scroll to explore', '放大后可横向与纵向滚动'])));
        frame.append(controls, viewport, caption);
      } else frame.append(link, caption);
      return frame;
    };

    const fragment = document.createDocumentFragment();
    fragment.append(element('p', 'report-lead', copy(report.lead)));
    if (report.contents) {
      const nav = element('nav', 'report-contents');
      nav.setAttribute('aria-label', copy(['Report contents', '报告目录']));
      report.contents.forEach(item => {
        const button = element('button', '', copy(item.label));
        button.type = 'button';
        button.addEventListener('click', () => {
          const heading = container.querySelector(`#report-${projectId}-${item.section}`);
          heading.scrollIntoView({block: 'start'});
          heading.focus({preventScroll: true});
        });
        nav.append(button);
      });
      fragment.append(nav);
    }
    report.sections.forEach((data, sectionIndex) => {
      const section = element('section', 'report-section');
      const heading = element('h3', 'report-heading', copy(data.title));
      heading.id = `report-${projectId}-${sectionIndex}`;
      heading.tabIndex = -1;
      section.setAttribute('aria-labelledby', heading.id);
      section.append(heading);
      paragraphs(section, data.paragraphs);

      if (data.tabs) {
        const chart = element('div', 'report-chart');
        const tabs = element('div', 'report-tabs');
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', copy(data.title));
        const panels = data.tabs.map((tab, index) => {
          const panel = element('div', 'report-panel');
          panel.id = `${heading.id}-panel-${index}`;
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', `${heading.id}-tab-${index}`);
          panel.tabIndex = 0;
          panel.hidden = index !== 0;
          panel.append(figure(tab.figure));
          return panel;
        });
        const select = (index, focus = false) => {
          [...tabs.children].forEach((button, i) => {
            button.setAttribute('aria-selected', String(i === index));
            button.tabIndex = i === index ? 0 : -1;
            panels[i].hidden = i !== index;
          });
          if (focus) tabs.children[index].focus();
        };
        data.tabs.forEach((tab, index) => {
          const button = element('button', 'report-tab', copy(tab.label));
          button.type = 'button';
          button.id = `${heading.id}-tab-${index}`;
          button.setAttribute('role', 'tab');
          button.setAttribute('aria-controls', panels[index].id);
          button.addEventListener('click', () => select(index));
          button.addEventListener('keydown', event => {
            let next;
            if (event.key === 'ArrowRight') next = (index + 1) % data.tabs.length;
            if (event.key === 'ArrowLeft') next = (index + data.tabs.length - 1) % data.tabs.length;
            if (event.key === 'Home') next = 0;
            if (event.key === 'End') next = data.tabs.length - 1;
            if (next !== undefined) { event.preventDefault(); select(next, true); }
          });
          tabs.append(button);
        });
        select(0);
        chart.append(tabs, ...panels);
        section.append(chart);
      }
      if (data.figures && !data.figuresAfter) {
        const figures = element('div', data.gallery ? 'report-figures report-gallery' : 'report-figures');
        figures.append(...data.figures.map(figure));
        section.append(figures);
      }
      if (data.code) {
        const block = element('figure', 'report-code');
        const pre = element('pre');
        pre.tabIndex = 0;
        pre.setAttribute('aria-label', data.codeSource);
        pre.append(element('code', '', data.code));
        block.append(pre, element('figcaption', 'report-figure-source', data.codeSource));
        section.append(block);
      }
      if (data.table) {
        const wrap = element('div', 'report-table-wrap');
        const table = element('table', 'report-table');
        table.setAttribute('aria-labelledby', heading.id);
        const head = element('thead');
        const headerRow = element('tr');
        copy(data.table.headers).forEach(label => {
          const cell = element('th', '', label);
          cell.scope = 'col';
          headerRow.append(cell);
        });
        head.append(headerRow);
        const body = element('tbody');
        data.table.rows.forEach(row => {
          const tr = element('tr');
          copy(row).forEach((value, index) => {
            const cell = element(index === 0 ? 'th' : 'td', '', value);
            if (index === 0) cell.scope = 'row';
            tr.append(cell);
          });
          body.append(tr);
        });
        table.append(head, body);
        wrap.append(table);
        section.append(wrap);
      }
      if (data.figuresAfter) {
        const figures = element('div', 'report-figures');
        figures.append(...data.figures.map(figure));
        section.append(figures);
      }
      paragraphs(section, data.paragraphsAfter);
      fragment.append(section);
    });
    const sources = element('details', 'report-sources');
    sources.append(element('summary', '', copy(['Sources & working material', '资料与来源'])));
    const list = element('ul');
    report.sources.forEach(source => list.append(element('li', '', source)));
    sources.append(list);
    if (report.references) {
      const references = element('ul', 'report-references');
      report.references.forEach(reference => {
        const item = element('li');
        const anchor = element('a', '', copy(reference.label));
        anchor.href = reference.href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        item.append(anchor);
        references.append(item);
      });
      sources.append(references);
    }
    fragment.append(sources);
    container.replaceChildren(fragment);
  };
})();
