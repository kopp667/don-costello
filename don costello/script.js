const apiKey = "2923df2"; // Remplacer par votre clé AP
let currentController = null;

function createSkeletonCard() {
  const sk = document.createElement("div");
  sk.className = "movie-card skeleton";
  sk.innerHTML = `
    <div class="skeleton-poster"></div>
    <div class="skeleton-line" style="width: 80%"></div>
    <div class="skeleton-line" style="width: 50%"></div>
  `;
  return sk;
}

async function searchMovies() {
  const query = document.getElementById("searchInput").value.trim();
  const container = document.getElementById("moviesContainer");
  const button = document.getElementById('searchButton');
  container.innerHTML = "";

  if (!query) {
    container.innerHTML = "<p>Entrez un titre de film pour commencer.</p>";
    return;
  }

  // Abort previous request
  if (currentController) {
    currentController.abort();
  }
  currentController = new AbortController();

  // Show loading state (prefer skeletons over spinner)
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-disabled', 'true');
  }
  container.setAttribute('aria-busy', 'true');

  // Render skeletons
  const skeletonCount = 8;
  for (let i = 0; i < skeletonCount; i++) {
    container.appendChild(createSkeletonCard());
  }

  try {
    const res = await fetch(`https://www.omdbapi.com/?apikey=${apiKey}&s=${encodeURIComponent(query)}`, { signal: currentController.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    container.innerHTML = "";

    if (data.Response === "False") {
      container.innerHTML = `<p>${data.Error || 'Aucun résultat trouvé.'}</p>`;
      return;
    }

    if (data.Search) {
      data.Search.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card rounded-xl p-3 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition transform bg-white border border-slate-200 dark:bg-slate-800/60 dark:border-slate-700";
        card.dataset.imdbid = movie.imdbID || '';

        const poster = document.createElement('div');
        poster.className = 'poster';
        const hasPoster = movie.Poster && movie.Poster !== "N/A";
        if (hasPoster) {
          const img = new Image();
          img.loading = 'lazy';
          img.src = movie.Poster;
          img.alt = movie.Title;
          img.onerror = () => {
            const ph = document.createElement('div');
            ph.className = 'poster-placeholder';
            ph.textContent = 'Aucune image';
            img.replaceWith(ph);
          };
          poster.appendChild(img);
        } else {
          const ph = document.createElement('div');
          ph.className = 'poster-placeholder';
          ph.textContent = 'Aucune image';
          poster.appendChild(ph);
        }
        card.appendChild(poster);

        const title = document.createElement('h3');
        title.className = 'mt-2 font-medium text-slate-900 dark:text-slate-100';
        title.textContent = movie.Title;
        const year = document.createElement('p');
        year.className = 'text-slate-500 dark:text-slate-400 text-sm';
        year.textContent = movie.Year;
        card.appendChild(title);
        card.appendChild(year);

        container.appendChild(card);
      });
    } else {
      container.innerHTML = "<p>Aucun résultat trouvé.</p>";
    }
  } catch (e) {
    if (e.name === 'AbortError') {
      // silently ignore aborted requests
      return;
    }
    container.innerHTML = "<p>Une erreur est survenue. Vérifiez votre connexion ou votre clé API.</p>";
  }
  finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute('aria-disabled');
    }
    container.setAttribute('aria-busy', 'false');
  }
}

async function openModal(imdbID) {
  if (!imdbID) return;
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  modal.style.display = 'block';
  modal.setAttribute('aria-hidden', 'false');
  body.innerHTML = '<div class="loading-wrapper"><div class="spinner" aria-label="Chargement"></div></div>';

  try {
    const res = await fetch(`https://www.omdbapi.com/?apikey=${apiKey}&i=${encodeURIComponent(imdbID)}&plot=short`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.Response === 'False') {
      body.innerHTML = `<p>${data.Error || 'Détails indisponibles.'}</p>`;
      return;
    }

    const hasPoster = data.Poster && data.Poster !== 'N/A';
    body.innerHTML = `
      <div class="poster">${hasPoster ? `<img src="${data.Poster}" alt="${data.Title}" loading="lazy"/>` : `<div class="poster-placeholder">Aucune image</div>`}</div>
      <div>
        <h2 id="modalTitle">${data.Title} (${data.Year})</h2>
        <p><strong>Type:</strong> ${data.Type || '—'}</p>
        <p><strong>Note IMDb:</strong> ${data.imdbRating || '—'}</p>
        <p><strong>Durée:</strong> ${data.Runtime || '—'}</p>
        <p><strong>Genre:</strong> ${data.Genre || '—'}</p>
        <p><strong>Réalisateur:</strong> ${data.Director || '—'}</p>
        <p><strong>Acteurs:</strong> ${data.Actors || '—'}</p>
        <p>${data.Plot || 'Synopsis indisponible.'}</p>
      </div>
    `;
  } catch (e) {
    body.innerHTML = '<p>Impossible de charger les détails.</p>';
  }
}

function closeModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  modal.setAttribute('aria-hidden', 'true');
  modal.style.display = 'none';
}

// Debounce for input typing
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

const debouncedSearch = debounce(searchMovies, 350);

// Wire up UI events
window.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('searchInput');
  const button = document.getElementById('searchButton');
  const themeToggle = document.getElementById('themeToggle');

  if (input) {
    input.addEventListener('input', debouncedSearch);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        searchMovies();
      }
      if (e.key === 'Escape') {
        input.value = '';
        document.getElementById('moviesContainer').innerHTML = '<p>Entrez un titre de film pour commencer.</p>';
      }
    });
  }

  if (button) {
    button.addEventListener('click', searchMovies);
  }

  // Delegated click to open modal
  const container = document.getElementById('moviesContainer');
  container.addEventListener('click', (e) => {
    const card = e.target.closest('.movie-card');
    if (card && card.dataset.imdbid) {
      openModal(card.dataset.imdbid);
    }
  });

  // Modal close interactions
  const modal = document.getElementById('modal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target.matches('[data-close]')) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (modal.getAttribute('aria-hidden') === 'false' && e.key === 'Escape') closeModal();
    });
  }

  // Theme persistence and toggle
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  function getSunSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 3a1 1 0 011 1v1a1 1 0 11-2 0V4a1 1 0 011-1zm0 12a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM4 9a1 1 0 100 2H5a1 1 0 100-2H4zm10 0a1 1 0 100 2h1a1 1 0 100-2h-1zM5.636 5.636a1 1 0 011.414 0l.707.707a1 1 0 11-1.414 1.414l-.707-.707a1 1 0 010-1.414zm7.071 7.071a1 1 0 011.414 0l.707.707a1 1 0 11-1.414 1.414l-.707-.707a1 1 0 010-1.414zM5.636 14.364a1 1 0 010-1.414l.707-.707a1 1 0 111.414 1.414l-.707.707a1 1 0 01-1.414 0zm7.071-7.071a1 1 0 010-1.414l.707-.707a1 1 0 111.414 1.414l-.707.707a1 1 0 01-1.414 0z"/><path d="M10 6a4 4 0 100 8 4 4 0 000-8z"/></svg>';
  }

  function getMoonSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8 8 0 1010.586 10.586z"/></svg>';
  }

  function renderThemeToggleIcon() {
    const isDark = root.classList.contains('dark');
    if (themeToggle) {
      themeToggle.innerHTML = isDark ? getMoonSVG() : getSunSVG();
      themeToggle.setAttribute('aria-label', isDark ? 'Basculer en mode clair' : 'Basculer en mode sombre');
      themeToggle.setAttribute('title', isDark ? 'Mode clair' : 'Mode sombre');
    }
  }

  renderThemeToggleIcon();

  themeToggle?.addEventListener('click', () => {
    const isDark = root.classList.toggle('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    renderThemeToggleIcon();
  });
});
