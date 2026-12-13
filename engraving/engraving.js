import { catalog } from './catalog.js';
import { drawPreview, loadImage } from './preview.js';

const byId = (id) => document.getElementById(id);
const layout = byId('quote-layout');
const form = byId('quote');
const preview = byId('preview');
const summary = byId('summary');
const fileInput = byId('image');
const shareButton = byId('share');
const downloadButton = byId('download');
const sizeInput = byId('size');
const textInput = byId('engraving-text');
const fields = {
  product: byId('product'),
  wood: byId('wood'),
  design: byId('design'),
  'content-type': byId('content-type'),
};
const routeNames = { personal: 'תמונה אישית', design: 'עיצוב של T‑Art', event: 'מזכרת לאירוע' };
const contentNames = { image: 'תמונה או לוגו', text: 'משפט', design: 'עיצוב של T‑Art' };
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const backgroundPhotos = new Map();
let route;
let upload;
let message = '';
let previewFile;
let revision = 0;
let uploadRevision = 0;
let productRevision = 0;

function whatsapp(text) {
  return `https://wa.me/${catalog.whatsapp}?text=${encodeURIComponent(text)}`;
}

for (const link of document.querySelectorAll('[data-help]')) {
  link.href = whatsapp('שלום טל, אשמח לעזרה עם חריטה בהתאמה אישית באתר T‑Art.');
}
byId('own-item').href = whatsapp('שלום טל, יש לי פריט משלי לאירוע. אפשר לבדוק אם הוא מתאים לחריטה?');

function fillSelect(select, choices, placeholder) {
  select.replaceChildren(new Option(placeholder, ''), ...choices.map(({ name, id }) => new Option(name, id)));
  select.options[0].disabled = true;
}

function showField(id, show) {
  const wrapper = byId(`${id}-fields`);
  wrapper.hidden = !show;
  for (const control of wrapper.querySelectorAll('input, select, textarea')) control.disabled = !show;
}

function imageFor(src) {
  if (!src) return Promise.resolve(null);
  if (!backgroundPhotos.has(src)) {
    backgroundPhotos.set(src, loadImage(src, { crossOrigin: 'anonymous' }).catch(() => {
      backgroundPhotos.delete(src);
      return null;
    }));
  }
  return backgroundPhotos.get(src);
}

function selectedProduct() {
  return route === 'event' ? catalog.products.find(({ id }) => id === fields.product.value) : undefined;
}

function contentType() {
  if (route === 'personal') return 'image';
  if (route === 'design') return 'design';
  return fields['content-type'].value;
}

function showContentFields() {
  const type = contentType();
  showField('file', type === 'image');
  showField('text', type === 'text');
  showField('design', type === 'design');
}

async function showProductFields() {
  const request = ++productRevision;
  const product = selectedProduct();
  showField('wood', route !== 'event' || Boolean(product?.wood));
  showField('size', route !== 'event' || Boolean(product?.size));
  showField('placement', Boolean(product?.placements));
  showField('content', Boolean(product));
  const previous = fields['content-type'].value;
  const choices = (product?.content ?? []).map((id) => ({ id, name: contentNames[id] }));
  fillSelect(fields['content-type'], choices, 'בחרו תוכן לחריטה');
  if (choices.some(({ id }) => id === previous)) fields['content-type'].value = previous;
  const placementOptions = (product?.placements ?? []).map((placement) => {
    const label = document.createElement('label');
    label.className = 'placement';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'placement';
    radio.value = placement.id;
    radio.required = true;
    const title = document.createElement('span');
    title.textContent = `${placement.name}, ${placement.direction}`;
    const thumbnail = document.createElement('canvas');
    thumbnail.width = 240;
    thumbnail.height = 163;
    thumbnail.setAttribute('aria-hidden', 'true');
    drawPreview(thumbnail, { product, placement, markArea: true });
    label.append(thumbnail, radio, title);
    return { label, thumbnail, placement };
  });
  byId('placements').replaceChildren(...placementOptions.map(({ label }) => label));
  showContentFields();
  refresh();
  await Promise.all(placementOptions.filter(({ placement }) => placement.photo).map(async ({ thumbnail, placement }) => {
    const productPhoto = await imageFor(placement.photo);
    if (request === productRevision) drawPreview(thumbnail, { product, placement, productPhoto, markArea: true });
  }));
}

function resetUpload() {
  uploadRevision++;
  upload = undefined;
  fileInput.value = '';
  fileInput.removeAttribute('aria-invalid');
  byId('file-status').textContent = '';
}

function activateRoute(nextRoute) {
  if (route === nextRoute) return;
  route = nextRoute;
  form.reset();
  resetUpload();
  fillSelect(fields.product, catalog.products, 'בחרו מזכרת');
  fillSelect(fields.wood, catalog.woods, 'בחרו סוג עץ');
  fillSelect(fields.design, catalog.designs, 'בחרו עיצוב');
  showField('product', route === 'event');
  showProductFields();
  for (const button of document.querySelectorAll('[data-route]')) {
    button.setAttribute('aria-pressed', String(button.dataset.route === route));
  }
  byId('route-title').textContent = routeNames[route];
  layout.hidden = false;
  byId('route-title').focus();
}

for (const button of document.querySelectorAll('[data-route]')) {
  button.addEventListener('click', () => activateRoute(button.dataset.route));
}

fileInput.addEventListener('change', async () => {
  const id = ++uploadRevision;
  const file = fileInput.files[0];
  upload = undefined;
  fileInput.removeAttribute('aria-invalid');
  byId('file-status').textContent = '';
  refresh();
  if (!file) return;
  const showError = (text) => {
    fileInput.value = '';
    fileInput.setAttribute('aria-invalid', 'true');
    byId('file-status').textContent = text;
  };
  if (!imageTypes.has(file.type) || file.size > 10_000_000) {
    showError('בחרו תמונת JPG, PNG או WebP בגודל של עד 10 MB.');
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (id !== uploadRevision) return;
    if (image.naturalWidth * image.naturalHeight > 32_000_000) {
      showError('רזולוציית התמונה גבוהה מדי. נסו תמונה קטנה יותר.');
      return;
    }
    upload = { file, image };
    refresh();
  } catch {
    if (id === uploadRevision) showError('לא הצלחנו לפתוח את התמונה. נסו לבחור קובץ אחר.');
  } finally {
    URL.revokeObjectURL(url);
  }
});

form.addEventListener('input', (event) => {
  if (event.target === fileInput || event.target === fields.product || event.target === fields['content-type']) return;
  refresh();
});
fields.product.addEventListener('change', showProductFields);
fields['content-type'].addEventListener('change', () => {
  showContentFields();
  refresh();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (contentType() === 'image' && !upload) {
    byId('file-status').textContent = 'בחרו תמונה כדי להכין את ההדמיה והסיכום.';
    fileInput.focus();
    return;
  }
  refresh();
});

async function refresh() {
  const current = ++revision;
  summary.hidden = true;
  previewFile = undefined;
  shareButton.hidden = true;
  downloadButton.disabled = true;
  byId('share-status').textContent = '';
  const product = selectedProduct();
  const type = contentType();
  const wood = catalog.woods.find(({ id }) => id === fields.wood.value && !fields.wood.disabled);
  const design = type === 'design' ? catalog.designs.find(({ id }) => id === fields.design.value) : undefined;
  const parsedSize = sizeInput.disabled ? '' : sizeInput.value.trim();
  const phrase = type === 'text' ? textInput.value.trim() : '';
  const choice = form.querySelector('input[name=placement]:checked')?.value;
  const placement = product?.placements?.find(({ id }) => id === choice);
  const selectedUpload = type === 'image' ? upload : undefined;
  const mode = route === 'event' ? 'משהו לקחת מהערב הזה' : 'סיפור שנשאר';
  const location = placement ? `${placement.name}, ${placement.direction}` : '';
  const caption = [product?.name, wood?.name, parsedSize, location].filter(Boolean).join(' / ');
  const ready = form.checkValidity() && (!sizeInput.required || sizeInput.disabled || parsedSize)
    && (type === 'image' && selectedUpload || type === 'text' && phrase || type === 'design' && design);
  byId('preview-status').textContent = ready ? 'מכינים את ההדמיה…' : 'השלימו את הבחירות כדי להכין הדמיה וסיכום.';
  const [designPhoto, productPhoto] = await Promise.all([imageFor(design?.photo), imageFor(placement?.photo)]);
  if (current !== revision) return;
  const image = selectedUpload?.image ?? designPhoto;
  drawPreview(preview, { product, wood, productPhoto, placement, image, phrase, caption });
  preview.setAttribute('aria-label', `הדמיית החריטה להמחשה בלבד${caption ? `, ${caption}` : ''}`);
  if ((design && !designPhoto) || (placement?.photo && !productPhoto)) {
    byId('preview-status').textContent = 'תמונת ההדמיה לא נטענה. נסו לעדכן את ההדמיה או פנו לטל.';
    return;
  }
  if (!ready) return;
  const details = [
    ['מסלול', `${mode} / ${routeNames[route]}`],
    ['מוצר', product?.name],
    ['עץ', wood?.name],
    ['מידה משוערת', parsedSize],
    ['מיקום וכיוון', location],
    ['תמונה מקורית', selectedUpload?.file.name],
    ['טקסט לחריטה', phrase],
    ['עיצוב', design && `${design.name} (${design.id})`],
  ].filter(([, value]) => value);
  const items = details.flatMap(([name, value]) => {
    const term = document.createElement('dt');
    term.textContent = name;
    const description = document.createElement('dd');
    description.textContent = value;
    return [term, description];
  });
  byId('summary-details').replaceChildren(...items);
  message = [
    'שלום טל, אשמח לקבל הצעת מחיר לחריטה.',
    ...details.map(([name, value]) => `${name}: ${value}`),
    selectedUpload ? 'אצרף את ההדמיה ואת התמונה המקורית.' : 'אצרף את ההדמיה.',
  ].join('\n');
  byId('send').href = whatsapp(message);
  byId('attachment-help').textContent = selectedUpload
    ? 'שמרו את ההדמיה וצרפו אותה בוואטסאפ יחד עם התמונה המקורית שהעליתם.'
    : 'שמרו את ההדמיה וצרפו אותה לבקשה בוואטסאפ.';
  summary.hidden = false;
  preview.toBlob((blob) => {
    if (current !== revision) return;
    if (!blob) {
      byId('preview-status').textContent = 'לא הצלחנו להכין קובץ הדמיה. נסו לעדכן את ההדמיה או פנו לטל.';
      return;
    }
    previewFile = new File([blob], 't-art-preview.png', { type: 'image/png' });
    downloadButton.disabled = false;
    byId('preview-status').textContent = '';
    const files = [previewFile, selectedUpload?.file].filter(Boolean);
    // The preview is generated here. Sharing stays disabled until it is checked on a physical phone.
    shareButton.hidden = !catalog.nativeSharingEnabled || typeof navigator.canShare !== 'function'
      || !navigator.canShare({ files, text: message });
  }, 'image/png');
}

downloadButton.addEventListener('click', () => {
  if (!previewFile) return;
  const url = URL.createObjectURL(previewFile);
  const link = document.createElement('a');
  link.href = url;
  link.download = previewFile.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
});
shareButton.addEventListener('click', async () => {
  if (!previewFile) return;
  const original = contentType() === 'image' ? upload?.file : undefined;
  const files = [previewFile, original].filter(Boolean);
  try {
    await navigator.share({ files, text: message });
    byId('share-status').textContent = 'בדקו שהסיכום והקבצים מופיעים בשיחה עם טל לפני השליחה.';
  } catch (error) {
    if (error.name !== 'AbortError') {
      byId('share-status').textContent = 'השיתוף לא הושלם. שמרו את ההדמיה וצרפו אותה בשיחה עם טל.';
    }
  }
});
