// On récupère la liste sauvegardée, ou on crée une liste de départ avec 2 exemples
let articles = JSON.parse(localStorage.getItem("mon_stock_complet")) || [
  { id: 1, nom: "Vis à bois 4x40 (boîte)", code: "VIS-440", categorie: "Quincaillerie", quantite: 10, seuil: 5 },
  { id: 2, nom: "Colliers Rilsan (sachet)", code: "RIL-100", categorie: "Camion", quantite: 3, seuil: 5 }
];

const formAjout = document.getElementById("form-ajout");
const inputNom = document.getElementById("nom-article");
const inputCode = document.getElementById("code-article");
const selectCat = document.getElementById("cat-article");
const inputQte = document.getElementById("qte-article");
const inputSeuil = document.getElementById("seuil-article");
const inputRecherche = document.getElementById("recherche");
const selectFiltreCat = document.getElementById("filtre-cat");
const checkboxFiltreBas = document.getElementById("filtre-bas");
const btnExportCsv = document.getElementById("btn-export-csv");
const btnExportJson = document.getElementById("btn-export-json");
const inputImportJson = document.getElementById("input-import-json");
const btnScanner = document.getElementById("btn-scanner");
const btnFermerScan = document.getElementById("btn-fermer-scan");
const lecteurCamera = document.getElementById("lecteur-camera");
const messageScan = document.getElementById("message-scan");
const listeArticles = document.getElementById("liste-articles");

let html5QrCode = null;
let scanActif = false;

function sauvegarder() {
  localStorage.setItem("mon_stock_complet", JSON.stringify(articles));
}

function afficherArticles() {
  listeArticles.innerHTML = "";

  const texteRecherche = inputRecherche.value.toLowerCase().trim();
  const categorieChoisie = selectFiltreCat.value;
  const seulementBas = checkboxFiltreBas.checked;

  const articlesFiltres = articles.filter(function (article) {
    const catArticle = article.categorie || "Dépôt";
    const codeArticle = (article.code || "").toLowerCase();
    const correspondNomOuCode =
      article.nom.toLowerCase().includes(texteRecherche) ||
      codeArticle.includes(texteRecherche);
    const correspondCat = categorieChoisie === "TOUTES" || catArticle === categorieChoisie;
    const estBas = article.quantite <= article.seuil;

    if (seulementBas) {
      return correspondNomOuCode && correspondCat && estBas;
    }
    return correspondNomOuCode && correspondCat;
  });

  if (articlesFiltres.length === 0) {
    listeArticles.innerHTML = '<p class="aucun-resultat">Aucun article trouvé.</p>';
    return;
  }

  articlesFiltres.forEach(function (article) {
    const catArticle = article.categorie || "Dépôt";
    const estBas = article.quantite <= article.seuil;

    const div = document.createElement("div");
    div.className = "article" + (estBas ? " alerte" : "");

    div.innerHTML = `
      <div class="infos">
        <strong>${article.nom}</strong>
        <span class="badge-cat">${catArticle}</span>
        ${article.code ? `<div class="code-badge">Code : ${article.code}</div>` : ""}
        <div class="message-alerte">${estBas ? "⚠️ Stock bas (seuil : " + article.seuil + ")" : ""}</div>
      </div>
      <div class="actions">
        <button class="btn btn-moins" onclick="modifierQuantite(${article.id}, -1)">-</button>
        <span class="quantite">${article.quantite}</span>
        <button class="btn btn-plus" onclick="modifierQuantite(${article.id}, 1)">+</button>
        <button class="btn btn-suppr" onclick="supprimerArticle(${article.id})" title="Supprimer">✕</button>
      </div>
    `;

    listeArticles.appendChild(div);
  });
}

function modifierQuantite(id, changement) {
  const article = articles.find(function (a) { return a.id === id; });
  if (article) {
    const nouvelleQte = article.quantite + changement;
    if (nouvelleQte >= 0) {
      article.quantite = nouvelleQte;
      sauvegarder();
      afficherArticles();
    }
  }
}

function supprimerArticle(id) {
  articles = articles.filter(function (a) { return a.id !== id; });
  sauvegarder();
  afficherArticles();
}

// --- LOGIQUE DE SCAN CAMERA ---
async function demarrerScan() {
  if (typeof Html5Qrcode === "undefined") {
    messageScan.textContent = "⚠️ Librairie de scan non chargée (vérifie ta connexion internet).";
    return;
  }

  lecteurCamera.hidden = false;
  btnFermerScan.hidden = false;
  btnScanner.hidden = true;
  messageScan.textContent = "Pointe la caméra vers un QR code ou un code-barres...";

  html5QrCode = new Html5Qrcode("lecteur-camera");
  scanActif = true;
  lecteurCamera.classList.add("scanner-plein-ecran");

  try {
    await html5QrCode.start(
  { facingMode: { ideal: "environment" } },
      {
        fps: 10,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const taille = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.8);
          return { width: taille, height: taille };
        }
      },
      function (texteLu) {
        traiterCodeScanne(texteLu.trim());
      }
    );
  } catch (err) {
    messageScan.textContent = "⚠️ Impossible d'accéder à la caméra (autorisation refusée ou pas de HTTPS).";
    arreterScan();
  }
}

async function arreterScan() {
  if (html5QrCode && scanActif) {
    try {
      await html5QrCode.stop();
    } catch (err) {
      // Ignore si déjà arrêté
    }
    html5QrCode.clear();
  }
  scanActif = false;
  lecteurCamera.classList.remove("scanner-plein-ecran");
  lecteurCamera.hidden = true;
  btnFermerScan.hidden = true;
  btnScanner.hidden = false;
}

function traiterCodeScanne(codeLu) {
  arreterScan();

  const articleTrouve = articles.find(function (a) {
    return (a.code || "").toLowerCase() === codeLu.toLowerCase();
  });

  if (articleTrouve) {
    inputRecherche.value = codeLu;
    selectFiltreCat.value = "TOUTES";
    checkboxFiltreBas.checked = false;
    afficherArticles();
    messageScan.textContent = "✅ Article trouvé : " + articleTrouve.nom;
  } else {
    inputCode.value = codeLu;
    inputNom.focus();
    messageScan.textContent = "➕ Code inconnu (" + codeLu + ") : ajouté dans le formulaire pour créer l'article !";
  }
}

// --- EXPORT / IMPORT ---
function telechargerFichier(contenu, nomFichier, typeMime) {
  const blob = new Blob([contenu], { type: typeMime });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  URL.revokeObjectURL(url);
}

function exporterCSV() {
  const entetes = ["Nom", "Code", "Categorie", "Quantite", "Seuil"];
  const lignes = articles.map(function (a) {
    const nomSecurise = '"' + String(a.nom).replaceAll('"', '""') + '"';
    const codeSecurise = '"' + String(a.code || "").replaceAll('"', '""') + '"';
    const catSecurisee = '"' + String(a.categorie || "Dépôt").replaceAll('"', '""') + '"';
    return [nomSecurise, codeSecurise, catSecurisee, a.quantite, a.seuil].join(";");
  });
  const csv = "\uFEFF" + [entetes.join(";"), ...lignes].join("\n");
  telechargerFichier(csv, "stock-consommables.csv", "text/csv;charset=utf-8;");
}

function exporterJSON() {
  const json = JSON.stringify(articles, null, 2);
  telechargerFichier(json, "stock-sauvegarde.json", "application/json");
}

function importerJSON(event) {
  const fichier = event.target.files[0];
  if (!fichier) return;

  const lecteur = new FileReader();
  lecteur.onload = function (e) {
    try {
      const donnees = JSON.parse(e.target.result);
      if (!Array.isArray(donnees)) {
        alert("Fichier JSON invalide.");
        return;
      }
      articles = donnees.map(function (item, index) {
        return {
          id: item.id || Date.now() + index,
          nom: String(item.nom || "Article"),
          code: String(item.code || ""),
          categorie: String(item.categorie || "Dépôt"),
          quantite: Number(item.quantite) || 0,
          seuil: Number(item.seuil) || 0
        };
      });
      sauvegarder();
      afficherArticles();
      alert("Import terminé !");
    } catch (err) {
      alert("Impossible de lire ce fichier JSON.");
    }
  };
  lecteur.readAsText(fichier);
  event.target.value = "";
}

formAjout.addEventListener("submit", function (event) {
  event.preventDefault();

  const nouvelArticle = {
    id: Date.now(),
    nom: inputNom.value.trim(),
    code: inputCode.value.trim(),
    categorie: selectCat.value,
    quantite: Number(inputQte.value),
    seuil: Number(inputSeuil.value)
  };

  articles.push(nouvelArticle);
  sauvegarder();
  afficherArticles();

  inputNom.value = "";
  inputCode.value = "";
  inputNom.focus();
});

inputRecherche.addEventListener("input", afficherArticles);
selectFiltreCat.addEventListener("change", afficherArticles);
checkboxFiltreBas.addEventListener("change", afficherArticles);
btnExportCsv.addEventListener("click", exporterCSV);
btnExportJson.addEventListener("click", exporterJSON);
inputImportJson.addEventListener("change", importerJSON);
btnScanner.addEventListener("click", demarrerScan);
btnFermerScan.addEventListener("click", arreterScan);

afficherArticles();