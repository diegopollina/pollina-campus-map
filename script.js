// =========================================
// INIZIALIZZAZIONE E CARICAMENTO
// =========================================

document.addEventListener("DOMContentLoaded", () => {
  caricaMappaSVG();
  caricaLocaliJSON();
});

async function caricaMappaSVG() {
  const risposta = await fetch("mappa.svg");
  document.getElementById("mappa-container").innerHTML = await risposta.text();
}

async function caricaLocaliJSON() {
  const risposta = await fetch("locali.json");
  const locali = await risposta.json();

  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  locali.forEach(l => {
    selectDa.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
    selectA.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
  });
}

// =========================================
// LOGICA DI SELEZIONE E INTERFACCIA
// =========================================

async function aggiornaEvidenziazione() {
  rimuoviSelezioniPrecedenti();

  const idPartenza = document.getElementById("select-da").value;
  const idDestinazione = document.getElementById("select-a").value;

  if (idPartenza) document.getElementById(idPartenza)?.classList.add("attivo-partenza");
  if (idDestinazione) document.getElementById(idDestinazione)?.classList.add("attivo-destinazione");

  const pannelloInfo = document.getElementById("pannello-info");

  if (idPartenza && idDestinazione && idPartenza !== idDestinazione) {
    try {
      const risposta = await fetch("grafo.json");
      const grafo = await risposta.json();

      const risultato = calcolaDijkstra(grafo, idPartenza, idDestinazione);

      if (risultato.nodi.length > 0) {
        disegnaPercorsoAnimato(risultato.nodi);
        
        // Aggiornamento informazioni a schermo
        const distanzaMetri = risultato.distanza;
        const tempoMinuti = Math.ceil(distanzaMetri / 60); 

        document.getElementById("info-distanza").innerText = distanzaMetri;
        document.getElementById("info-tempo").innerText = tempoMinuti;
        pannelloInfo.style.display = "block";
      }
    } catch (errore) {
      console.error("Errore nel calcolo del percorso:", errore);
    }
  } else {
    pannelloInfo.style.display = "none";
  }
}

function selezionaDaMappa(idEdificio) {
  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  if (!selectDa.value) {
    selectDa.value = idEdificio;
  } else if (!selectA.value && selectDa.value !== idEdificio) {
    selectA.value = idEdificio;
  } else {
    selectDa.value = idEdificio;
    selectA.value = "";
  }

  aggiornaEvidenziazione();
}

function resetMappa() {
  document.getElementById("select-da").value = "";
  document.getElementById("select-a").value = "";
  document.getElementById("pannello-info").style.display = "none";
  rimuoviSelezioniPrecedenti();
}

// =========================================
// MOTORE DI RICERCA (DIJKSTRA)
// =========================================

function calcolaDijkstra(grafo, nodoPartenza, nodoArrivo) {
  const distanze = {};
  const precedenti = {};
  const nonVisitati = new Set(Object.keys(grafo));

  for (let nodo in grafo) {
    distanze[nodo] = Infinity;
    precedenti[nodo] = null;
  }
  distanze[nodoPartenza] = 0;

  while (nonVisitati.size > 0) {
    let nodoCorrente = null;
    let distanzaMinima = Infinity;

    for (let nodo of nonVisitati) {
      if (distanze[nodo] < distanzaMinima) {
        distanzaMinima = distanze[nodo];
        nodoCorrente = nodo;
      }
    }

    if (nodoCorrente === null || nodoCorrente === nodoArrivo) break;

    nonVisitati.delete(nodoCorrente);

    for (let vicino in grafo[nodoCorrente]) {
      let nuovaDistanza = distanze[nodoCorrente] + grafo[nodoCorrente][vicino];
      if (nuovaDistanza < distanze[vicino]) {
        distanze[vicino] = nuovaDistanza;
        precedenti[vicino] = nodoCorrente;
      }
    }
  }

  const percorso = [];
  let nodoAttuale = nodoArrivo;
  while (nodoAttuale) {
    percorso.unshift(nodoAttuale);
    nodoAttuale = precedenti[nodoAttuale];
  }

  if (percorso[0] === nodoPartenza) {
    return {
      nodi: percorso,
      distanza: distanze[nodoArrivo]
    };
  } else {
    return { nodi: [], distanza: 0 };
  }
}

// =========================================
// DISEGNO E GEOMETRIA SVG
// =========================================

function ottieniCoordinateNodo(idNodo) {
  const elemento = document.getElementById(idNodo);
  if (!elemento) return null;

  if (elemento.tagName.toLowerCase() === "circle") {
    return `${elemento.getAttribute("cx")},${elemento.getAttribute("cy")}`;
  }

  const rect = elemento.querySelector("rect") || elemento;
  const x = parseFloat(rect.getAttribute("x")) + parseFloat(rect.getAttribute("width")) / 2;
  const y = parseFloat(rect.getAttribute("y")) + parseFloat(rect.getAttribute("height")) / 2;

  return `${x},${y}`;
}

function disegnaPercorsoAnimato(nodi) {
  const svgRoot = document.querySelector("#mappa-container svg");
  if (!svgRoot) return;

  const puntiStringa = nodi
    .map(id => ottieniCoordinateNodo(id))
    .filter(Boolean)
    .join(" ");

  if (puntiStringa) {
    const gDinamico = document.createElementNS("http://www.w3.org/2000/svg", "g");
    gDinamico.id = "layer-percorso-dinamico";

    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", puntiStringa);
    polyline.setAttribute("class", "percorso-animato"); // Applica l'effetto serpentina

    gDinamico.appendChild(polyline);

    // Inseriamo la polilinea sotto il layer degli edifici per non coprire il testo
    const layerEdifici = svgRoot.querySelector("#layer-edifici");
    if (layerEdifici) {
      svgRoot.insertBefore(gDinamico, layerEdifici);
    } else {
      svgRoot.appendChild(gDinamico);
    }
  }
}

function rimuoviSelezioniPrecedenti() {
  document.querySelectorAll(".attivo-destinazione, .attivo-partenza").forEach(el => {
    el.classList.remove("attivo-destinazione", "attivo-partenza");
  });
  document.querySelector("#layer-percorso-dinamico")?.remove();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', { scope: './' });
    } catch (errore) {
      console.error('Registrazione Service Worker fallita:', errore);
    }
  });
}