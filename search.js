const apiKey = 'T_L2dyswEBXa0bybqYh6dr2E98ZHwrrl195ca6Y0wBF1zc6_gCE';
let wszyscyGracze = []; // Baza wszystkich pobranych graczy

// --- 1. POBIERANIE DANYCH Z API ---
async function pobierzGraczy() {
    const playersContainer = document.getElementById('players-list');
    
    try {
        // Pobieramy 50 graczy, żeby mieć z czego filtrować
        const url = `https://api.pandascore.co/csgo/players?per_page=50&token=${apiKey}`;
        const proxy = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
        
        const res = await fetch(proxy);
        wszyscyGracze = await res.json();
        
        // Zanim wyświetlimy graczy, generujemy dla nich checkboxy
        wygenerujFiltry(wszyscyGracze);
        renderujGraczy(wszyscyGracze);
        
    } catch (error) {
        playersContainer.innerHTML = '<p style="color:#ef4444; text-align:center;">Błąd ładowania bazy graczy z serwera.</p>';
    }
}

// --- 2. DYNAMICZNE GENEROWANIE FILTRÓW ---
function wygenerujFiltry(gracze) {
    const teamContainer = document.getElementById('filter-teams');
    const countryContainer = document.getElementById('filter-countries');
    
    teamContainer.innerHTML = '';
    countryContainer.innerHTML = '';
    
    // Zbieramy unikalne nazwy drużyn i krajów używając Set()
    const unikalneDruzyny = new Set();
    const unikalneKraje = new Set();
    
    gracze.forEach(gracz => {
        if (gracz.current_team && gracz.current_team.name) {
            unikalneDruzyny.add(gracz.current_team.name);
        }
        if (gracz.nationality) {
            unikalneKraje.add(gracz.nationality);
        }
    });

    // Tworzymy checkboxy dla drużyn
    unikalneDruzyny.forEach(druzyna => {
        teamContainer.innerHTML += `
            <label style="display:block; margin-bottom:5px; cursor:pointer;">
                <input type="checkbox" class="team-checkbox" value="${druzyna}"> ${druzyna}
            </label>
        `;
    });

    // Tworzymy checkboxy dla krajów
    unikalneKraje.forEach(kraj => {
        countryContainer.innerHTML += `
            <label style="display:block; margin-bottom:5px; cursor:pointer;">
                <input type="checkbox" class="country-checkbox" value="${kraj}"> ${kraj}
            </label>
        `;
    });

    // Dodajemy nasłuchiwanie na zmiany w nowo stworzonych checkboxach
    document.querySelectorAll('.team-checkbox, .country-checkbox').forEach(box => {
        box.addEventListener('change', filtrujGraczy);
    });
}

// --- 3. RYSOWANIE GRACZY NA STRONIE ---
function renderujGraczy(graczeDoWyswietlenia) {
    const container = document.getElementById('players-list');
    container.innerHTML = '';

    if (graczeDoWyswietlenia.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#94a3b8; padding: 20px;">Brak graczy spełniających podane kryteria.</p>';
        return;
    }

    graczeDoWyswietlenia.forEach(gracz => {
        // Jeśli gracz nie ma zdjęcia z API, dajemy mu domyślny avatar
        const zdjecie = gracz.image_url ? gracz.image_url : 'https://ui-avatars.com/api/?name=' + gracz.name + '&background=334155&color=fff&size=80';
        const imieNazwisko = (gracz.first_name && gracz.last_name) ? `${gracz.first_name} "${gracz.name}" ${gracz.last_name}` : gracz.name;
        const druzyna = gracz.current_team ? gracz.current_team.name : 'Brak drużyny';
        const kraj = gracz.nationality ? gracz.nationality : 'Nieznany';

        const card = document.createElement('div');
        card.className = 'player-card'; // Używamy klasy z Twojego CSS
        card.innerHTML = `
            <img src="${zdjecie}" alt="${gracz.name}">
            <div class="player-info">
                <h2>${gracz.name}</h2>
                <p class="name">${imieNazwisko}</p>
                <div style="display: flex; gap: 15px; margin-top: 10px;">
                    <span style="font-size: 12px; background: #334155; padding: 4px 8px; border-radius: 4px;">🏳️ ${kraj}</span>
                    <span style="font-size: 12px; background: #38bdf8; color: #0f172a; padding: 4px 8px; border-radius: 4px; font-weight: bold;">🛡️ ${druzyna}</span>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// --- 4. LOGIKA FILTROWANIA (Serce wyszukiwarki) ---
function filtrujGraczy() {
    // 1. Co wpisano w pole tekstowe na górze?
    const szukanyTekst = document.getElementById('searchInput').value.toLowerCase();
    
    // 2. Które checkboxy drużyn są zaznaczone?
    const zaznaczoneDruzyny = Array.from(document.querySelectorAll('.team-checkbox:checked')).map(cb => cb.value);
    
    // 3. Które checkboxy krajów są zaznaczone?
    const zaznaczoneKraje = Array.from(document.querySelectorAll('.country-checkbox:checked')).map(cb => cb.value);

    // 4. Przepuszczamy wszystkich graczy przez filtry
    const przefiltrowani = wszyscyGracze.filter(gracz => {
        // Filtr tekstowy (szukamy po nicku, imieniu lub nazwisku)
        const imieNazwisko = `${gracz.first_name || ''} ${gracz.name || ''} ${gracz.last_name || ''}`.toLowerCase();
        const pasujeTekst = imieNazwisko.includes(szukanyTekst);

        // Filtr drużyny (jeśli nie ma zaznaczonych, traktujemy jako "pasuje")
        const nazwaDruzyny = gracz.current_team ? gracz.current_team.name : '';
        const pasujeDruzyna = zaznaczoneDruzyny.length === 0 || zaznaczoneDruzyny.includes(nazwaDruzyny);

        // Filtr kraju (jeśli nie ma zaznaczonych, traktujemy jako "pasuje")
        const nazwaKraju = gracz.nationality || '';
        const pasujeKraj = zaznaczoneKraje.length === 0 || zaznaczoneKraje.includes(nazwaKraju);

        return pasujeTekst && pasujeDruzyna && pasujeKraj;
    });

    // 5. Rysujemy na nowo przefiltrowaną listę
    renderujGraczy(przefiltrowani);
}

// Podpinamy wyszukiwarkę tekstową (reaguje przy każdym puszczeniu klawisza)
document.getElementById('searchInput').addEventListener('keyup', filtrujGraczy);

// Startujemy aplikację
pobierzGraczy();