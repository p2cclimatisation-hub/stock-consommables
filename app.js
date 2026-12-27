const SOUS_CATEGORIES = {
  "Climatisation": ["Goulotte", "Support", "Cuivre", "Condensat", "Câble télécommande","Autre / Non classé"],
  "Électricité": ["Câble", "Disjoncteur", "Fourniture", "Goulotte", "Wago", "Divers","Autre / Non classé"],
  "Plomberie": ["Longueur PVC", "Raccord PVC","Autre / Non classé"],
 "Quincaillerie": ["Autre / Non classé"],
  "Vis/Chevilles/Fixations": ["Autre / Non classé"]
};

function remplirSousCategories(selectEl, categorie, valeurParDefaut = "TOUTES") {
  if (!selectEl) return;
  const liste = SOUS_CATEGORIES[categorie] || [];
  selectEl.innerHTML = "";

const optDefault = document.createElement("option");
  optDefault.value = valeurParDefaut;
  optDefault.textContent = valeurParDefaut === "TOUTES"
    ? "Toutes les sous-catégories"
    : "";
  selectEl.appendChild(optDefault);

  liste.forEach((sousCat) => {
    const opt = document.createElement("option");
    opt.value = sousCat;
    opt.textContent = sousCat;
    selectEl.appendChild(opt);
  });

  // Masque automatiquement le menu s'il n'y a pas de sous-catégories (ex: Quincaillerie)
  selectEl.disabled = false;
  selectEl.style.display = liste.length > 0 ? "" : "none";
}

const API_URL = "https://script.google.com/macros/s/AKfycbxVA-28qTCQfxax0mBta0I8nYOf0ZGl-bNbDHv1kk1KZuRiSj41lOWwMrlEJvf2O_Iv/exec";


let articles = JSON.parse(localStorage.getItem("mon_stock_complet")) || [];

const formAjout = document.getElementById("form-ajout");
const inputNom = document.getElementById("nom-article");
const inputCode = document.getElementById("code-article");
const selectCat = document.getElementById("cat-article");
const inputQte = document.getElementById("qte-article");
const inputSeuil = document.getElementById("seuil-article");
const inputRecherche = document.getElementById("recherche");
const selectFiltreCat = document.getElementById("filtre-cat");
const selectSousCat = document.getElementById("sous-cat-article");
const zoneCheckPrecision = document.getElementById("zone-check-precision");
const checkPrecision = document.getElementById("check-precision");
const inputPrecision = document.getElementById("precision-article");
const selectFiltreSousCat = document.getElementById("filtre-sous-cat");
const zoneEmplacement = document.getElementById("zone-emplacement");
const selectEmplacement = document.getElementById("emplacement-article");
const btnNouvelEmplacement = document.getElementById("btn-nouvel-emplacement");
const inputNouvelEmplacement = document.getElementById("nouvel-emplacement-article");
const inputFournisseur = document.getElementById("fournisseur-article");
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
async function chargerDepuisCloud() {
  if (!API_URL || API_URL.includes("COLLE_ICI")) return;

  try {
    const res = await fetch(API_URL, { method: "GET" });
    if (!res.ok) return;

    const data = await res.json();
    if (data && data.ok && Array.isArray(data.articles) && data.articles.length > 0) {
      articles = data.articles;
      localStorage.setItem("mon_stock_complet", JSON.stringify(articles));
      afficherArticles();
    }
  } catch (err) {
    console.warn("Synchro lecture impossible (mode local conservé) :", err);
  }
}

async function envoyerVersCloud() {
  if (!API_URL || API_URL.includes("COLLE_ICI")) return;

  try {
    await fetch(API_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ articles })
    });
  } catch (err) {
    console.warn("Synchro écriture impossible (mode local conservé) :", err);
  }
}
function sauvegarder() {
  localStorage.setItem("mon_stock_complet", JSON.stringify(articles));
  envoyerVersCloud();
  mettreAJourStatutReseau(true);
}

function afficherArticles() {
  listeArticles.innerHTML = "";

  const texteRecherche = inputRecherche.value.toLowerCase().trim();
  const categorieChoisie = selectFiltreCat.value;
  const sousCatChoisie = selectFiltreSousCat ? selectFiltreSousCat.value : "TOUTES";
const seulementBas = checkboxFiltreBas ? checkboxFiltreBas.checked : false;  const articlesFiltres = articles.filter(function (article) {
    const catArticle = article.categorie || "Dépôt";
    const codeArticle = (article.code || "").toLowerCase();
    const fournisseurArticle = (article.fournisseur || "").toLowerCase();
    const correspondNomOuCode =
      article.nom.toLowerCase().includes(texteRecherche) ||
      codeArticle.includes(texteRecherche)||
      fournisseurArticle.includes(texteRecherche);
      const sousCatArticle = article.sousCategorie || "";
    const correspondSousCat =
      sousCatChoisie === "TOUTES" || sousCatArticle === sousCatChoisie;
    const correspondCat = categorieChoisie === "TOUTES" || catArticle === categorieChoisie;
    const seuilArticle = article.seuil ?? 2;
    if (seulementBas) {
    return correspondNomOuCode && correspondCat && correspondSousCat && estBas;
  }
   return correspondNomOuCode && correspondCat && correspondSousCat;
   });
  if (articlesFiltres.length === 0) {
    listeArticles.innerHTML = '<p class="aucun-resultat">Aucun article trouvé.</p>';
    return;
  }

  articlesFiltres.forEach(function (article) {
    const catArticle = article.categorie || "Dépôt";
    const seuilArticle = article.seuil ?? 2;
    const estBas = article.quantite <= seuilArticle;

    const div = document.createElement("div");
    div.className = "article" + (estBas ? " alerte" : "");

    div.innerHTML = `
      <div class="infos">
        <strong>${article.nom}</strong>
        <span class="badge-cat">${catArticle}</span>
        ${article.sousCategorie ? `<span class="badge-sous-cat">${article.sousCategorie}</span>` : ""}
        ${article.code ? `<div class="code-badge">Code : ${article.code}</div>` : ""}
        <div class="message-alerte">${estBas ? "⚠️ Stock bas (seuil : " + seuilArticle + ")" : ""}</div>
      </div> <div class="fournisseur-info" style="display:none; font-size:0.85em; margin-top:4px; opacity:0.85;">Fournisseur : ${article.fournisseur || "Non renseigné"}</div>
      <div class="actions">
        <button class="btn btn-moins" onclick="modifierQuantite(${article.id}, -1)">-</button>
        <span class="quantite" onclick="modifierQuantiteDirecte(${article.id})" title="Cliquer pour modifier la quantité" role="button" tabindex="0">${article.quantite}</span>
        <button class="btn btn-plus" onclick="modifierQuantite(${article.id}, 1)">+</button>
        <button class="btn btn-seuil" onclick="modifierSeuil(${article.id})" title="Modifier le seuil">Seuil (${seuilArticle})</button>
        <button class="btn btn-suppr" onclick="supprimerArticle(${article.id})" title="Supprimer">✕</button>
      </div>
    `;
const zoneInfos = div.querySelector(".infos");
const ligneFournisseur = div.querySelector(".fournisseur-info");
if (zoneInfos && ligneFournisseur) {
  zoneInfos.style.cursor = "pointer";
  zoneInfos.addEventListener("click", () => {
    ligneFournisseur.style.display = ligneFournisseur.style.display === "none" ? "block" : "none";
  });
}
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
function modifierQuantiteDirecte(id) {
  const article = articles.find(function (a) { return a.id === id; });
  if (!article) return;

  const saisie = prompt('Nouvelle quantité pour "' + article.nom + '" :', article.quantite);
  if (saisie === null) return;

  const nouvelleQte = parseInt(saisie.trim(), 10);
  if (Number.isNaN(nouvelleQte) || nouvelleQte < 0) {
    alert('Merci de saisir un nombre entier supérieur ou égal à 0.');
    return;
  }

  article.quantite = nouvelleQte;
  sauvegarder();
  afficherArticles();
}
function supprimerArticle(id) {
  const article = articles.find((a) => a.id === id);
  const nom = article ? article.nom : "cet article";

  if (!confirm(`Supprimer définitivement "${nom}" du stock ?`)) {
    return;
  }

  articles = articles.filter(function (a) { return a.id !== id; });
  sauvegarder();
  afficherArticles();
}

function modifierSeuil(id) {
  const article = articles.find((a) => a.id === id);
  if (!article) return;

  const actuel = article.seuil ?? 2;
  const saisie = prompt(`Nouveau seuil de stock bas pour "${article.nom}" :`, actuel);
  if (saisie === null) return;

  const texte = saisie.trim();
  if (texte === "") return;

  const valeur = Number(texte);
  if (Number.isNaN(valeur) || valeur < 0) return;

  article.seuil = valeur;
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
  { facingMode: "environment" },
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
         seuil: Number.isNaN(Number(item.seuil)) ? 2 : Math.max(0, Number(item.seuil)),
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
const seuilSaisi = Number(inputSeuil.value);
  const seuil = inputSeuil.value === "" || Number.isNaN(seuilSaisi) ? 2 : Math.max(0, seuilSaisi);
const emplacementSaisi = inputNouvelEmplacement ? inputNouvelEmplacement.value.trim() : "";
      const emplacementChoisi = selectEmplacement ? selectEmplacement.value : "";
      const emplacementFinal = emplacementSaisi || emplacementChoisi;
const precisionFinale = (checkPrecision && checkPrecision.checked && inputPrecision)
  ? inputPrecision.value.trim()
  : "";
  const fournisseurFinal = inputFournisseur ? inputFournisseur.value.trim() : "";
      const nouvelArticle = {
        id: Date.now(),
        nom: inputNom.value.trim(),
        code: inputCode.value.trim(),
        categorie: selectCat.value,
        sousCategorie: selectSousCat ? selectSousCat.value : "",
        precision: precisionFinale,
        fournisseur: fournisseurFinal,
        emplacement: emplacementFinal,
        quantite: Number(inputQte.value),
        seuil,
      };

      articles.push(nouvelArticle);
      sauvegarder();
      afficherArticles();

      inputNom.value = "";
      inputCode.value = "";
      inputQte.value = "";
      inputSeuil.value = "";
      if (inputFournisseur) inputFournisseur.value = "";
      if (inputNouvelEmplacement) {
        inputNouvelEmplacement.value = "";
        inputNouvelEmplacement.hidden = true;
      }
      if (selectEmplacement) selectEmplacement.value = "";
      if (zoneEmplacement) zoneEmplacement.hidden = true;
      if (selectSousCat) {
        selectSousCat.disabled = !selectCat.value;
        remplirSousCategories(selectSousCat, selectCat.value, "");
      }
  inputNom.focus();
});

inputRecherche.addEventListener("input", afficherArticles);
selectCat.addEventListener("change", () => {
  if (selectSousCat) {
    selectSousCat.disabled = !selectCat.value;
    remplirSousCategories(selectSousCat, selectCat.value, "");
  }
  if (typeof mettreAJourEmplacements === "function") {
    mettreAJourEmplacements();
  }
});

selectFiltreCat.addEventListener("change", () => {
  remplirSousCategories(selectFiltreSousCat, selectFiltreCat.value, "TOUTES");
  afficherArticles();
});

selectFiltreSousCat.addEventListener("change", afficherArticles);

remplirSousCategories(selectSousCat, selectCat.value, "");
selectSousCat.disabled = false;
remplirSousCategories(selectFiltreSousCat, selectFiltreCat.value, "TOUTES");
if (typeof checkboxFiltreBas !== "undefined" && checkboxFiltreBas) checkboxFiltreBas.addEventListener("change", afficherArticles);
btnExportCsv.addEventListener("click", exporterCSV);
btnExportJson.addEventListener("click", exporterJSON);
inputImportJson.addEventListener("change", importerJSON);
btnScanner.addEventListener("click", demarrerScan);
btnFermerScan.addEventListener("click", arreterScan);

afficherArticles();
chargerDepuisCloud();
function genererListeCommande() {
  const articlesBas = articles.filter(function (a) {
    const seuil = typeof a.seuil !== 'undefined' ? a.seuil : (typeof seuilGlobal !== 'undefined' ? seuilGlobal : 0);
    return a.quantite <= seuil;
  });

  if (articlesBas.length === 0) {
    alert('Aucun article en stock bas pour le moment.');
    return;
  }

  let texte = 'LISTE DE COMMANDE (' + new Date().toLocaleDateString('fr-FR') + ')\n';
  texte += '-----------------------------\n';

  articlesBas.forEach(function (a) {
    const seuil = typeof a.seuil !== 'undefined' ? a.seuil : (typeof seuilGlobal !== 'undefined' ? seuilGlobal : 0);
    const manquant = Math.max(1, seuil - a.quantite);
    const code = a.code ? ' [' + a.code + ']' : '';
    texte += '- ' + a.nom + code + ' : reste ' + a.quantite + ' (seuil ' + seuil + ') -> commander ' + manquant + '\n';
  });

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texte).then(function () {
      alert('Liste copiée ! Tu peux la coller dans un SMS ou un email.\n\n' + texte);
    }).catch(function () {
      prompt('Copie cette liste de commande :', texte);
    });
  } else {
    prompt('Copie cette liste de commande :', texte);
  }
}
function mettreAJourStatutReseau(modifLocale = false) {
  const badge = document.getElementById('badge-statut');
  if (!badge) return;

  if (navigator.onLine) {
    badge.className = 'badge-statut badge-online';
    badge.textContent = modifLocale ? '● En ligne · Sauvegardé' : '● En ligne';
  } else {
    badge.className = 'badge-statut badge-offline';
    badge.textContent = '● Hors ligne · Local';
  }
}

window.addEventListener('online', function () { mettreAJourStatutReseau(false); });
window.addEventListener('offline', function () { mettreAJourStatutReseau(false); });
document.addEventListener('DOMContentLoaded', function () { mettreAJourStatutReseau(false); });
const catSelect = document.getElementById("cat-article");
const sousCatSelect = document.getElementById("sous-cat-article");

const precisionInput = document.getElementById("precision-article");

function resetPrecision() {
  if (!zoneCheckPrecision || !checkPrecision || !precisionInput) return;
  zoneCheckPrecision.hidden = true;
  checkPrecision.checked = false;
  precisionInput.hidden = true;
  precisionInput.value = "";
}

// Quand on change de catégorie (ex. Climatisation)
catSelect?.addEventListener("change", () => {
  const hasCat = catSelect.value !== "";
  if (sousCatSelect) {
    sousCatSelect.disabled = !hasCat;
    if (!hasCat) sousCatSelect.value = "";
  }
  resetPrecision();
});

// Quand on choisit une sous-catégorie (ex. Goulotte)
sousCatSelect?.addEventListener("change", () => {
  const hasSousCat = sousCatSelect.value !== "";
  if (!zoneCheckPrecision) return;

  zoneCheckPrecision.hidden = !hasSousCat;
  if (!hasSousCat) {
    checkPrecision.checked = false;
    precisionInput.hidden = true;
    precisionInput.value = "";
  }
});

// Quand on coche / décoche la 3e sous-catégorie
checkPrecision?.addEventListener("change", () => {
  if (!precisionInput) return;
  precisionInput.hidden = !checkPrecision.checked;
  if (!checkPrecision.checked) {
    precisionInput.value = "";
  }
});