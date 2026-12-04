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

function aggiornaEvidenziazione() {
  const idDa = document.getElementById("select-da").value;
  const idA = document.getElementById("select-a").value;

  // Rimuove eventuali evidenziazioni precedenti
  document.querySelectorAll("#layer-edifici g").forEach(edificio => {
    edificio.classList.remove("selezionato-da", "selezionato-a");
  });

  // Applica le nuove classi simmetriche
  if (idDa) {
    document.getElementById(idDa)?.classList.add("selezionato-da");
  }
  if (idA) {
    document.getElementById(idA)?.classList.add("selezionato-a");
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
    // Se entrambi sono già selezionati o clicco lo stesso, resetta
    selectDa.value = idEdificio;
    selectA.value = "";
  }

  aggiornaEvidenziazione();
}