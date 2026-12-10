(() => {
  'use strict';

  const CART_KEY = 'huong-vi-ba-mien-cart-v1';
  const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
  const products = {
    'cha-com-lang-vong': { name: 'Chả cốm Làng Vòng', price: 125000, unit: 'Gói 250 g' },
    'tra-sen-tay-ho': { name: 'Trà sen Tây Hồ', price: 168000, unit: 'Hộp 100 g' },
    'me-xung-thien-huong': { name: 'Mè xửng Thiên Hương', price: 85000, unit: 'Hộp 300 g' },
    'tom-chua-hue': { name: 'Tôm chua Huế', price: 115000, unit: 'Hũ 250 g' },
    'banh-pia-soc-trang': { name: 'Bánh pía Sóc Trăng', price: 99000, unit: 'Hộp 4 bánh' },
    'ca-phe-phin-buon-ma-thuot': { name: 'Cà phê phin Buôn Ma Thuột', price: 155000, unit: 'Gói 250 g' }
  };
  let cart = readCart();
  let toastTimer = 0;
  let lastCartFocus = null;

  function readCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
      const safe = {};
      Object.entries(stored).forEach(([id, quantity]) => {
        const count = Math.floor(Number(quantity));
        if (products[id] && Number.isFinite(count) && count > 0) safe[id] = Math.min(count, 99);
      });
      return safe;
    } catch (_) { return {}; }
  }

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (_) { /* Giỏ vẫn hoạt động trong phiên hiện tại. */ }
    renderCart();
    renderContactCart();
  }

  function cartCount() { return Object.values(cart).reduce((sum, quantity) => sum + quantity, 0); }
  function cartTotal() { return Object.entries(cart).reduce((sum, [id, quantity]) => sum + products[id].price * quantity, 0); }

  function showToast(message) {
    let toast = document.querySelector('.ui-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'ui-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3500);
  }

  function addToCart(id) {
    if (!products[id]) return;
    cart[id] = Math.min((cart[id] || 0) + 1, 99);
    saveCart();
    showToast(`Đã thêm ${products[id].name} vào giỏ quà.`);
  }

  function createCartDrawer() {
    const overlay = document.createElement('div');
    overlay.className = 'cart-overlay';
    overlay.setAttribute('data-cart-overlay', '');
    const drawer = document.createElement('aside');
    drawer.id = 'cart-drawer';
    drawer.className = 'cart-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Giỏ quà của bạn');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    drawer.innerHTML = '<div class="cart-drawer__header"><div><p class="eyebrow">NHỮNG MÓN ĐÃ CHỌN</p><h2>Giỏ quà</h2></div><button class="cart-close" type="button" data-cart-close aria-label="Đóng giỏ quà">×</button></div><div class="cart-drawer__items" data-cart-items></div><div class="cart-drawer__footer" data-cart-footer></div>';
    document.body.append(overlay, drawer);

    document.querySelectorAll('[data-cart-toggle]').forEach(button => button.addEventListener('click', () => openCart(button)));
    drawer.querySelector('[data-cart-close]').addEventListener('click', closeCart);
    overlay.addEventListener('click', closeCart);
    drawer.addEventListener('click', event => {
      const button = event.target.closest('[data-cart-action]');
      if (!button) return;
      const id = button.dataset.cartId;
      if (!products[id]) return;
      if (button.dataset.cartAction === 'increase') cart[id] = Math.min((cart[id] || 0) + 1, 99);
      if (button.dataset.cartAction === 'decrease') {
        const next = (cart[id] || 0) - 1;
        if (next > 0) cart[id] = next; else delete cart[id];
      }
      if (button.dataset.cartAction === 'remove') delete cart[id];
      saveCart();
    });
    drawer.addEventListener('click', event => {
      if (event.target.matches('[data-cart-clear]')) {
        cart = {};
        saveCart();
        showToast('Đã làm trống giỏ quà.');
      }
    });
    document.addEventListener('keydown', event => {
      if (!drawer.classList.contains('is-open')) return;
      if (event.key === 'Escape') closeCart();
      if (event.key === 'Tab') {
        const focusables = [...drawer.querySelectorAll('button:not([disabled]), a[href]')];
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    renderCart();
  }

  function openCart(trigger) {
    lastCartFocus = trigger || document.activeElement;
    const drawer = document.querySelector('.cart-drawer');
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.add('is-open');
    document.querySelector('.cart-overlay').classList.add('is-open');
    document.body.classList.add('has-overlay');
    drawer.querySelector('[data-cart-close]').focus();
  }

  function closeCart() {
    const drawer = document.querySelector('.cart-drawer');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    document.querySelector('.cart-overlay').classList.remove('is-open');
    document.body.classList.remove('has-overlay');
    if (lastCartFocus?.isConnected) lastCartFocus.focus();
  }

  function renderCart() {
    const count = cartCount();
    document.querySelectorAll('[data-cart-count]').forEach(node => {
      node.textContent = String(count);
      node.setAttribute('aria-label', `${count} sản phẩm trong giỏ`);
    });
    const itemsRoot = document.querySelector('[data-cart-items]');
    const footer = document.querySelector('[data-cart-footer]');
    if (!itemsRoot || !footer) return;
    itemsRoot.replaceChildren();
    footer.replaceChildren();

    if (!count) {
      const empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.textContent = 'Giỏ quà đang trống. Hãy chọn một thức quà để bắt đầu.';
      itemsRoot.append(empty);
      const browse = document.createElement('a');
      browse.href = 'shop.html#catalog';
      browse.className = 'button';
      browse.textContent = 'Khám phá đặc sản';
      footer.append(browse);
      return;
    }
    Object.entries(cart).forEach(([id, quantity]) => {
      const product = products[id];
      const item = document.createElement('div');
      item.className = 'cart-item';
      const title = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = product.name;
      const unit = document.createElement('p');
      unit.textContent = product.unit;
      title.append(h3, unit);
      const price = document.createElement('span');
      price.className = 'cart-item__price';
      price.textContent = currency.format(product.price * quantity);
      const controls = document.createElement('div');
      controls.className = 'cart-item__controls';
      [['decrease', '−', `Giảm số lượng ${product.name}`], ['increase', '+', `Tăng số lượng ${product.name}`], ['remove', 'Xóa', `Xóa ${product.name}`]].forEach(([action, label, aria]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.cartAction = action;
        button.dataset.cartId = id;
        button.setAttribute('aria-label', aria);
        button.textContent = label;
        if (action === 'remove') button.className = 'cart-remove';
        controls.append(button);
        if (action === 'decrease') {
          const number = document.createElement('span');
          number.textContent = String(quantity);
          number.setAttribute('aria-label', `Số lượng ${quantity}`);
          controls.append(number);
        }
      });
      item.append(title, price, controls);
      itemsRoot.append(item);
    });
    const total = document.createElement('p');
    total.className = 'cart-total';
    const label = document.createElement('span');
    label.textContent = 'Tạm tính';
    const value = document.createElement('strong');
    value.textContent = currency.format(cartTotal());
    total.append(label, value);
    const checkout = document.createElement('a');
    checkout.className = 'button';
    checkout.href = 'contact.html?cart=1';
    checkout.textContent = 'Tiến hành đặt hàng';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'cart-clear';
    clear.setAttribute('data-cart-clear', '');
    clear.textContent = 'Xóa tất cả';
    footer.append(total, checkout, clear);
  }

  function initNavigation() {
    const page = document.body.dataset.page;
    document.querySelectorAll('[data-nav-page]').forEach(link => {
      const active = link.dataset.navPage === page;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('#site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
        nav.classList.toggle('is-open', open);
      });
      nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }));
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) {
          nav.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
    }
    document.querySelectorAll('[data-back-to-top]').forEach(button => button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })));
  }

  function initMembers() {
    const dialog = document.querySelector('#member-dialog');
    if (!dialog) return;
    document.querySelectorAll('[data-member-open]').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.memberOpen;
      const template = document.querySelector(`#member-detail-${id}`);
      if (!template) return;
      dialog.querySelector('[data-member-dialog-title]').textContent = `Thành viên ${id} — ${button.dataset.memberRole}`;
      dialog.querySelector('[data-member-dialog-content]').replaceChildren(template.content.cloneNode(true));
      dialog.showModal();
    }));
    dialog.querySelector('[data-modal-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }

  function initStories() {
    const tabs = [...document.querySelectorAll('.story-tabs [data-story-tab]')];
    const panels = [...document.querySelectorAll('[data-story-panel]')];
    if (!tabs.length || !panels.length) return;
    const selectStory = (story, fromNext = false) => {
      if (!panels.some(panel => panel.dataset.storyPanel === story)) return;
      tabs.forEach(tab => {
        const active = tab.dataset.storyTab === story;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach(panel => {
        const active = panel.dataset.storyPanel === story;
        if (!active) panel.querySelectorAll('audio, video').forEach(media => media.pause());
        panel.hidden = !active;
      });
      if (fromNext) {
        tabs.find(tab => tab.dataset.storyTab === story).focus({ preventScroll: true });
        document.querySelector(`[data-story-panel="${story}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      showToast(`Đang đọc: ${tabs.find(tab => tab.dataset.storyTab === story).textContent.trim()}.`);
    };
    document.querySelectorAll('[data-story-tab]').forEach(button => button.addEventListener('click', () => selectStory(button.dataset.storyTab, !button.closest('.story-tabs'))));
    document.querySelector('.story-tabs').addEventListener('keydown', event => {
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!delta) return;
      event.preventDefault();
      const next = tabs[(index + delta + tabs.length) % tabs.length];
      next.focus();
      selectStory(next.dataset.storyTab);
    });

    const mediaFeatures = [...document.querySelectorAll('.media-feature')];
    const allMedia = mediaFeatures.flatMap(feature => [...feature.querySelectorAll('audio, video')]);
    allMedia.forEach(media => media.addEventListener('play', () => {
      allMedia.forEach(other => { if (other !== media && !other.paused) other.pause(); });
    }));
    mediaFeatures.forEach(feature => {
      const audio = feature.querySelector('audio');
      const video = feature.querySelector('video');
      feature.querySelectorAll('[data-audio-speed]').forEach(button => button.addEventListener('click', () => {
        if (!audio) return;
        audio.playbackRate = Number(button.dataset.audioSpeed);
        feature.querySelectorAll('[data-audio-speed]').forEach(item => {
          const active = item === button;
          item.classList.toggle('active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        showToast(`Tốc độ phát ${button.textContent.trim()}.`);
      }));
      function bindChapters(media, attribute) {
        if (!media) return;
        const buttons = [...feature.querySelectorAll(`[${attribute}]`)];
        buttons.forEach(button => button.addEventListener('click', () => {
          const target = Number(button.getAttribute(attribute));
          const seek = () => { media.currentTime = Math.min(target, Math.max(0, media.duration - .1)); media.play().catch(() => {}); };
          if (Number.isFinite(media.duration)) seek(); else media.addEventListener('loadedmetadata', seek, { once: true });
        }));
        media.addEventListener('timeupdate', () => {
          const active = [...buttons].reverse().find(button => Number(button.getAttribute(attribute)) <= media.currentTime);
          buttons.forEach(button => button.classList.toggle('active', button === active));
        });
      }
      bindChapters(audio, 'data-audio-chapter');
      bindChapters(video, 'data-video-chapter');
    });
  }

  function initShop() {
    const cards = [...document.querySelectorAll('.product-card[data-product-id]')];
    if (!cards.length) return;
    const filterButtons = [...document.querySelectorAll('[data-filter]')];
    const countNode = document.querySelector('[data-filter-count]');
    const emptyNode = document.querySelector('[data-filter-empty]');
    const validRegions = new Set(['all', 'bac', 'trung', 'nam']);
    function filter(region, updateUrl = false) {
      const selected = validRegions.has(region) ? region : 'all';
      let shown = 0;
      cards.forEach(card => {
        const visible = selected === 'all' || card.dataset.region === selected;
        card.hidden = !visible;
        if (visible) shown++;
      });
      filterButtons.forEach(button => {
        const active = button.dataset.filter === selected;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      if (countNode) countNode.textContent = `Hiển thị ${shown} đặc sản`;
      if (emptyNode) emptyNode.hidden = shown !== 0;
      if (updateUrl) {
        const url = new URL(window.location.href);
        if (selected === 'all') url.searchParams.delete('region'); else url.searchParams.set('region', selected);
        history.replaceState({}, '', url);
      }
    }
    const initialRegion = new URLSearchParams(window.location.search).get('region') || 'all';
    filter(initialRegion);
    filterButtons.forEach(button => button.addEventListener('click', () => {
      filter(button.dataset.filter, true);
      showToast(`Đã lọc: ${button.textContent.trim()}.`);
    }));
    document.querySelector('[data-filter-reset]')?.addEventListener('click', () => { filter('all', true); showToast('Đang hiển thị tất cả đặc sản.'); });
    document.querySelectorAll('[data-add-to-cart]').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.addToCart)));

    const quickDialog = document.createElement('dialog');
    quickDialog.className = 'quick-view-dialog';
    quickDialog.setAttribute('aria-labelledby', 'quick-view-title');
    quickDialog.innerHTML = '<button type="button" class="dialog-close" aria-label="Đóng xem nhanh" data-quick-close>×</button><p class="eyebrow">CÂU CHUYỆN ĐẶC SẢN</p><h2 id="quick-view-title"></h2><p class="quick-view__meta" data-quick-meta></p><p data-quick-description></p><strong class="quick-view__price" data-quick-price></strong><div class="quick-view__actions"><button type="button" class="button" data-quick-add>Thêm vào giỏ</button><button type="button" class="button button--outline" data-quick-close>Tiếp tục xem</button></div>';
    document.body.append(quickDialog);
    document.querySelectorAll('[data-quick-view]').forEach(button => button.addEventListener('click', () => {
      const card = cards.find(item => item.dataset.productId === button.dataset.quickView);
      if (!card) return;
      quickDialog.dataset.productId = card.dataset.productId;
      quickDialog.querySelector('#quick-view-title').textContent = card.dataset.productName;
      quickDialog.querySelector('[data-quick-meta]').textContent = `${card.dataset.productOrigin} · ${card.dataset.productUnit}`;
      quickDialog.querySelector('[data-quick-description]').textContent = card.dataset.productDescription;
      quickDialog.querySelector('[data-quick-price]').textContent = currency.format(Number(card.dataset.price));
      quickDialog.showModal();
    }));
    quickDialog.querySelectorAll('[data-quick-close]').forEach(button => button.addEventListener('click', () => quickDialog.close()));
    quickDialog.querySelector('[data-quick-add]').addEventListener('click', () => { addToCart(quickDialog.dataset.productId); quickDialog.close(); });
    quickDialog.addEventListener('click', event => { if (event.target === quickDialog) quickDialog.close(); });
  }

  function renderContactCart() {
    const summary = document.querySelector('#cart-summary');
    if (!summary) return;
    const mode = document.querySelector('input[name="requestType"]:checked')?.value;
    const entries = Object.entries(cart);
    summary.hidden = !entries.length || mode === 'tour';
    summary.replaceChildren();
    if (summary.hidden) return;
    const title = document.createElement('h3');
    title.textContent = 'Giỏ quà đã chọn';
    const list = document.createElement('ul');
    entries.forEach(([id, quantity]) => {
      const item = document.createElement('li');
      item.textContent = `${products[id].name} × ${quantity} — ${currency.format(products[id].price * quantity)}`;
      list.append(item);
    });
    const total = document.createElement('strong');
    total.textContent = `Tạm tính: ${currency.format(cartTotal())}`;
    summary.append(title, list, total);
  }

  function initContact() {
    const form = document.querySelector('#contact-form');
    if (!form) return;
    const packageField = form.querySelector('[data-package-field]');
    const tourField = form.querySelector('[data-tour-field]');
    const packageSelect = form.querySelector('#package-select');
    const tourSelect = form.querySelector('#tour-select');
    const modal = document.querySelector('#confirmation-modal');
    const params = new URLSearchParams(window.location.search);
    const requestedTour = params.get('tour');
    const requestedPackage = params.get('package');
    if (requestedTour && [...tourSelect.options].some(option => option.value === requestedTour)) {
      form.querySelector('input[name="requestType"][value="tour"]').checked = true;
      tourSelect.value = requestedTour;
    } else if (requestedPackage && [...packageSelect.options].some(option => option.value === requestedPackage)) {
      form.querySelector('input[name="requestType"][value="product"]').checked = true;
      packageSelect.value = requestedPackage;
    }
    const dateInput = form.elements.preferredDate;
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    dateInput.min = localToday;

    function updateMode() {
      const mode = form.querySelector('input[name="requestType"]:checked').value;
      packageField.hidden = mode === 'tour';
      tourField.hidden = mode !== 'tour';
      packageSelect.disabled = mode === 'tour';
      tourSelect.disabled = mode !== 'tour';
      renderContactCart();
      clearError('package'); clearError('tour');
    }
    form.querySelectorAll('input[name="requestType"]').forEach(radio => radio.addEventListener('change', updateMode));
    updateMode();

    function setError(name, message) {
      const node = form.querySelector(`[data-error-for="${name}"]`);
      if (node) node.textContent = message;
      const input = form.elements[name];
      if (input instanceof HTMLElement) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    function clearError(name) { setError(name, ''); }
    form.querySelectorAll('input, select, textarea').forEach(input => {
      input.addEventListener('input', () => { if (input.name) clearError(input.name); });
      input.addEventListener('change', () => { if (input.name) clearError(input.name); });
    });

    function validate() {
      ['fullName', 'phone', 'email', 'preferredDate', 'partySize', 'package', 'tour', 'message'].forEach(clearError);
      let first = null;
      const error = (name, message, element = form.elements[name]) => { setError(name, message); if (!first && element instanceof HTMLElement) first = element; };
      const name = form.elements.fullName.value.trim();
      const phone = form.elements.phone.value.replace(/[\s().-]/g, '');
      const email = form.elements.email.value.trim();
      const date = form.elements.preferredDate.value;
      const quantity = Number(form.elements.partySize.value);
      const mode = form.querySelector('input[name="requestType"]:checked').value;
      if (name.length < 2) error('fullName', 'Vui lòng nhập họ tên có ít nhất 2 ký tự.');
      if (!/^(?:\+84|0)\d{9}$/.test(phone)) error('phone', 'Nhập số điện thoại Việt Nam gồm 10 chữ số hoặc mã +84.');
      if (!form.elements.email.checkValidity() || !email) error('email', 'Vui lòng nhập địa chỉ email hợp lệ.');
      if (!date || date < localToday) error('preferredDate', 'Chọn ngày hôm nay hoặc ngày sắp tới.');
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) error('partySize', 'Số lượng cần từ 1 đến 100.');
      if (mode === 'tour' && !tourSelect.value) error('tour', 'Vui lòng chọn khung giờ Food Tour.', tourSelect);
      if (mode === 'product' && !packageSelect.value && cartCount() === 0) error('package', 'Chọn một combo hoặc thêm sản phẩm vào giỏ quà.', packageSelect);
      if (form.elements.allergyNotice.checked && !form.elements.message.value.trim()) error('message', 'Vui lòng ghi rõ lưu ý dị ứng trong phần ghi chú.');
      if (first) { first.focus(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
      return true;
    }

    function addConfirmationLine(list, label, value) {
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = value || 'Không có';
      list.append(term, detail);
    }
    function renderConfirmation() {
      const body = modal.querySelector('[data-confirmation-body]');
      body.replaceChildren();
      const list = document.createElement('dl');
      list.className = 'confirmation-summary';
      const mode = form.querySelector('input[name="requestType"]:checked');
      addConfirmationLine(list, 'Nhu cầu', mode.closest('label').textContent.trim());
      addConfirmationLine(list, 'Họ và tên', form.elements.fullName.value.trim());
      addConfirmationLine(list, 'Số điện thoại', form.elements.phone.value.trim());
      addConfirmationLine(list, 'Email', form.elements.email.value.trim());
      addConfirmationLine(list, 'Ngày dự kiến', form.elements.preferredDate.value);
      addConfirmationLine(list, 'Số lượng / số khách', form.elements.partySize.value);
      if (mode.value === 'tour') addConfirmationLine(list, 'Khung giờ', tourSelect.selectedOptions[0]?.textContent.trim());
      else {
        if (packageSelect.value) addConfirmationLine(list, 'Combo', packageSelect.selectedOptions[0]?.textContent.trim());
        if (cartCount()) addConfirmationLine(list, 'Giỏ quà', Object.entries(cart).map(([id, quantity]) => `${products[id].name} × ${quantity}`).join('; '));
        if (cartCount()) addConfirmationLine(list, 'Tạm tính giỏ', currency.format(cartTotal()));
      }
      const extras = [form.elements.woodBox.checked && 'Hộp gỗ', form.elements.handwrittenCard.checked && 'Thiệp tay', form.elements.allergyNotice.checked && 'Lưu ý dị ứng'].filter(Boolean);
      addConfirmationLine(list, 'Tùy chọn thêm', extras.join(', '));
      addConfirmationLine(list, 'Địa chỉ / ghi chú', form.elements.message.value.trim());
      body.append(list);
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validate()) return;
      renderConfirmation();
      modal.showModal();
    });
    modal.querySelector('[data-confirmation-close]').addEventListener('click', () => modal.close());
    modal.querySelector('[data-confirmation-confirm]').addEventListener('click', () => {
      const mode = form.querySelector('input[name="requestType"]:checked').value;
      if (mode !== 'tour') { cart = {}; saveCart(); }
      modal.close();
      form.reset();
      packageSelect.value = '';
      tourSelect.value = '';
      updateMode();
      showToast('Đã chốt phiếu đăng ký demo. Cảm ơn bạn!');
    });
    modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });

    const map = document.querySelector('#branch-map');
    const address = document.querySelector('[data-branch-address]');
    document.querySelectorAll('[data-branch]').forEach(button => button.addEventListener('click', () => {
      document.querySelectorAll('[data-branch]').forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      map.src = button.dataset.mapSrc;
      map.title = `Bản đồ địa điểm minh họa tại ${button.textContent.trim()}`;
      address.textContent = `Địa điểm minh họa: ${button.dataset.address}`;
      showToast(`Đang xem bản đồ ${button.textContent.trim()}.`);
    }));
  }

  /* === [NEW: ANIMATION & POLISH] === */
  function initEditorialMotion() {
    const header = document.querySelector('.site-header');
    if (header) {
      let scrollFrame = 0;
      const updateHeader = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 60);
        scrollFrame = 0;
      };
      updateHeader();
      window.addEventListener('scroll', () => {
        if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateHeader);
      }, { passive: true });
    }

    // Không ẩn nội dung khi người dùng giảm chuyển động hoặc trình duyệt thiếu observer.
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const blocks = document.querySelectorAll([
      'main section',
      'main .editorial-block',
      'main .member-card',
      'main .product-card',
      'main .timeline-item',
      'main .tour-stop',
      'main blockquote',
      'main .region-row'
    ].join(', '));
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    blocks.forEach(block => {
      block.classList.add('reveal-on-scroll');
      observer.observe(block);
    });
  }

  initNavigation();
  createCartDrawer();
  initMembers();
  initStories();
  initShop();
  initContact();
  initEditorialMotion();
})();
