async function zaladujPelneRankingi() {
    const apiKey = 'T_L2dyswEBXa0bybqYh6dr2E98ZHwrrl195ca6Y0wBF1zc6_gCE';
    const proxy = 'https://api.codetabs.com/v1/proxy?quest=';
    const listaDruzyn = document.getElementById('ranking-druzyn-full');
    const listaZawodnikow = document.getElementById('ranking-zawodnikow-full');

    try {
        // --- POBIERANIE DRUŻYN ---
        const resDruzyny = await fetch(proxy + encodeURIComponent(`https://api.pandascore.co/csgo/teams?per_page=10&token=${apiKey}`));
        const druzyny = await resDruzyny.json();

        listaDruzyn.innerHTML = '';
        druzyny.forEach((druzyna, index) => {
            // Jeśli drużyna ma logo - wyświetlamy je. Jeśli nie - dajemy ikonę zastępczą (🎮)
            const logo = druzyna.image_url 
                ? `<img src="${druzyna.image_url}" alt="logo" style="width: 24px; height: 24px; object-fit: contain; margin: 0 15px; border-radius: 4px; background: #334155; padding: 2px;">` 
                : `<span style="font-size: 18px; margin: 0 15px;">🎮</span>`;

            listaDruzyn.innerHTML += `
                <li style="display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid #334155;">
                    <span class="rank" style="width: 25px; color:#38bdf8; font-weight:bold; font-size: 16px;">${index + 1}.</span> 
                    ${logo} 
                    <strong style="font-size: 16px; color: #e2e8f0;">${druzyna.name}</strong>
                </li>`;
        });

        // --- POBIERANIE ZAWODNIKÓW ---
        const resZawodnicy = await fetch(proxy + encodeURIComponent(`https://api.pandascore.co/csgo/players?per_page=10&token=${apiKey}`));
        const zawodnicy = await resZawodnicy.json();

        listaZawodnikow.innerHTML = '';
        zawodnicy.forEach((zawodnik, index) => {
            // Pobieramy narodowość gracza, jak nie ma to "Nieznany"
            const kraj = zawodnik.nationality ? zawodnik.nationality : 'Nieznany';
            
            listaZawodnikow.innerHTML += `
                <li style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #334155;">
                    <div style="display: flex; align-items: center;">
                        <span class="rank" style="width: 25px; color:#38bdf8; font-weight:bold; font-size: 16px;">${index + 1}.</span> 
                        <strong style="font-size: 16px; color: #e2e8f0; margin-left: 10px;">${zawodnik.name}</strong>
                    </div>
                    <span style="font-size: 11px; background: #334155; padding: 4px 8px; border-radius: 4px; color: #cbd5e1;">🏳️ ${kraj}</span>
                </li>`;
        });

    } catch (error) {
        console.error(error);
        listaDruzyn.innerHTML = '<li style="color: #ef4444;">Błąd pobierania danych.</li>';
        listaZawodnikow.innerHTML = '<li style="color: #ef4444;">Błąd pobierania danych.</li>';
    }
}

zaladujPelneRankingi();