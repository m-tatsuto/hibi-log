{
  const $ = (id) => document.getElementById(id);
  const { scenes, phases, lights, weatherNames, countries, regions } = current.api;
  let view = location.hash === '#weather' ? 'weather' : 'jp',
    page = 0,
    variant = 0,
    before = false;
  const compare = typeof prior !== 'undefined';
  $('compare').hidden = !compare;
  const options = (id, pairs) => pairs.forEach(([value, text]) => $(id).add(new Option(text, value)));
  options('weather', Object.entries(weatherNames));
  options('scene', Object.entries(scenes));
  options('light', Object.entries(lights));
  options('country', [['', 'すべての国・地域'], ...countries.map((row) => [row.code, row.name])]);
  for (let month = 1; month <= 12; month++) $('month').add(new Option(month + '月', month));
  $('month').value = '4';
  $('light').value = 'day';
  if (view === 'weather') $('scene').value = 'lake';
  const studyPlaces = {
    coast: 'JP-04',
    island: 'JP-47',
    mountain: 'CH',
    forest: 'CA-QC',
    city: 'JP-13',
    village: 'JP-26',
    desert: 'MA',
    savanna: 'KE',
    river: 'GB',
    polar: 'AQ',
    fields: 'JP-01',
    lake: 'JP-25',
  };
  const palette = [
    ['春', 4, 'north'],
    ['夏', 7, 'north'],
    ['秋', 10, 'north'],
    ['冬', 1, 'north'],
    ['雨季', 7, 'monsoon-north'],
    ['乾季', 1, 'monsoon-north'],
    ['常緑', 7, 'equatorial'],
  ];
  const open = document.querySelector('dialog');
  const batch = 12;
  let generation = 0;
  function update() {
    const id = ++generation;
    const skies = view === 'weather';
    if (skies) before = false;
    const weather = before || skies ? 'auto' : $('weather').value;
    const edition = before ? prior : current;
    const { api } = edition;
    const samples = view === 'study',
      original = view === 'fallback',
      world = view === 'world';
    for (const tab of document.querySelectorAll('[data-view]'))
      tab.setAttribute('aria-pressed', tab.dataset.view === view);
    $('country').parentElement.hidden = !world;
    $('scene').parentElement.hidden = !samples && !skies;
    $('weather').parentElement.hidden = skies || before;
    $('compare').hidden = !compare || skies;
    $('month').parentElement.hidden = $('light').parentElement.hidden = samples || original;
    $('change').hidden = original;
    $('compare').textContent = before ? '変更後に戻る' : '変更前を見る';
    $('compare').setAttribute('aria-pressed', String(before));
    const country = world ? $('country').value : 'JP';
    const date = (m) => '2026-' + String(m).padStart(2, '0') + '-15';
    let items;
    if (skies) {
      const scene = $('scene').value;
      const [country, region = ''] = studyPlaces[scene].split('-');
      const place = api.cleanPlace({ country, region, scene, variant, light: $('light').value });
      items = Object.entries(weatherNames)
        .filter(([code]) => code !== 'auto')
        .map(([code, name]) => ({
          title: name,
          subtitle: api.placeLabel(place) + ' ・ ' + lights[place.light],
          spec: api.sceneFor(place, date($('month').value), code),
        }));
    } else if (original)
      items = Object.keys(phases)
        .slice(0, 4)
        .map((phase) => ({ title: phases[phase], subtitle: '場所なし', spec: { phase, weather } }));
    else if (samples) {
      const scene = $('scene').value;
      const [country, region = ''] = studyPlaces[scene].split('-');
      items = palette.flatMap(([title, m, climate]) =>
        Object.keys(lights).map((light) => ({
          title: title + '　' + lights[light],
          subtitle: scenes[scene] + ' ・ 手動設定',
          spec: api.sceneFor(
            api.cleanPlace({ country, region, variant, scene, light, climate }),
            date(m),
            weather,
          ),
        })),
      );
    } else {
      const list = country
        ? [
            ...(world ? [{ code: '', name: countries.find((item) => item.code === country).name }] : []),
            ...regions(country),
          ]
        : countries;
      items = list.map((item) => {
        const place = api.cleanPlace({
          country: country || item.code,
          region: country ? item.code : '',
          variant,
          light: $('light').value,
        });
        const spec = api.sceneFor(place, date($('month').value), weather);
        const label = api.motifName ? api.motifName(spec) : scenes[spec.scene];
        return {
          title: item.name,
          subtitle: (spec.climate === 'equatorial' ? '常緑' : phases[spec.phase]) + ' ・ ' + label,
          spec,
        };
      });
    }
    if (weather !== 'auto') for (const item of items) item.subtitle += ' ・ ' + weatherNames[weather];
    const pages = Math.ceil(items.length / batch);
    $('total').textContent =
      (before ? '変更前　' : '') +
      (samples ? '全12景のうち、' + scenes[$('scene').value] + '　' : '') +
      items.length +
      '枚';
    $('pager').hidden = pages === 1;
    $('number').textContent = page + 1 + ' / ' + pages;
    $('back').disabled = !page;
    $('next').disabled = page === pages - 1;
    const grid = $('plates');
    grid.replaceChildren();
    const queue = items.slice(page * batch, page * batch + batch).map((item) => {
      const cell = document.createElement('button');
      const text = document.createTextNode(item.title);
      const note = document.createElement('small');
      note.textContent = item.subtitle;
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      cell.append(canvas, text, note);
      cell.onclick = () => {
        const fig = open.querySelector('figure');
        fig.replaceChildren(edition.draw(item.spec), text.cloneNode(true), note.cloneNode(true));
        open.showModal();
      };
      grid.appendChild(cell);
      return { canvas, item };
    });
    function next() {
      if (id !== generation || !queue.length) return;
      const { canvas, item } = queue.shift();
      const image = edition.draw(item.spec);
      canvas.width = 900;
      canvas.height = 360;
      canvas.getContext('2d').drawImage(image, 0, 0, 900, 360);
      image.width = 0;
      requestAnimationFrame(next);
    }
    next();
  }
  open.onclick = (e) => {
    if (e.target === open) open.close();
  };
  for (const tab of document.querySelectorAll('[data-view]'))
    tab.onclick = () => {
      view = tab.dataset.view;
      if (location.protocol !== 'file:')
        history.replaceState(null, '', location.pathname + (view === 'weather' ? '#weather' : ''));
      page = 0;
      update();
    };
  $('change').onclick = () => {
    variant = (variant + 1) % 10000;
    update();
  };
  $('compare').onclick = () => {
    before = !before;
    update();
  };
  $('back').onclick = () => {
    page--;
    update();
  };
  $('next').onclick = () => {
    page++;
    update();
  };
  document.querySelectorAll('select').forEach(
    (el) =>
      (el.onchange = () => {
        if (el.id === 'country' || el.id === 'scene') page = 0;
        update();
      }),
  );
  update();
}
