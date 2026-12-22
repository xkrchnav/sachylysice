# Přihlášky na turnaje → Google Sheets

Formulář na stránce turnaje posílá přihlášky do této webové aplikace Google
Apps Scriptu. Skript je navázaný přímo na tabulku s připravenými sloupci.
V listu `Prihlasy` používá prvních sedm:

`Datum | Turnaj | Zadane_Jmeno | Zadany_Email | Zadany_Telefon | Zadany_Nick | Souhlas_GDPR`

## Co se do tabulky zapíše

| Sloupec | Hodnota |
| --- | --- |
| `Datum` | datum a čas uložení přihlášky ve formátu `RRRR-MM-DD HH:MM:SS`, čas pásma Europe/Prague |
| `Turnaj` | název turnaje z webu |
| `Zadane_Jmeno` | celé jméno z jednoho pole, nerozdělené na jméno a příjmení |
| `Zadany_Email` | e-mail z formuláře |
| `Zadany_Telefon` | telefon z formuláře |
| `Zadany_Nick` | výsledná přezdívka pro výsledky a žebříček (viz níže) |
| `Souhlas_GDPR` | `Ano` |

**Přezdívka:** hráč ji nemusí vyplnit. Když pole nechá prázdné, skript vytvoří
`křestní jméno + iniciála příjmení` – například z `Jan Novák` vznikne `Jan N.`.
Tituly (`Ing.`, `Mgr.`) a přívlastky (`ml.`, `st.`) se přeskakují. Pokud už
takové jméno někdo používá, přidá se číslo: `Jan N. 2`, `Jan N. 3`…
Vlastní vyplněnou přezdívku skript potichu nemění; když je obsazená, vrátí
chybu a hráč zvolí jinou, nebo pole nechá prázdné.

Jedinečnost se porovnává bez ohledu na velikost písmen, diakritiku a
interpunkci proti hodnotám ve sloupcích `Zadany_Nick` a `Verejne_Jmeno`
a také proti jménům aktuálního žebříčku (`src/data/zebricek.json`), která
formulář posílá ve skrytém poli `obsazena`. Do `Zadany_Nick` se vždy zapíše
výsledná přezdívka (i automaticky vytvořená).

**Sloupce navíc:** `Stav`, `Hrac_ID`, `Verejne_Jmeno` a případné další sloupce
vpravo skript nepřepisuje – zapisuje jen do `A:G`. Sloupec `Verejne_Jmeno`
jen čte kvůli kontrole jedinečnosti. Prvních sedm hlaviček musí být přesně
v uvedeném pořadí.

E-mail ani telefon se nikde na webu nezveřejňují. Přihláška se uloží jen
s vyplněným jménem, e-mailem, telefonem a zaškrtnutým souhlasem. Všechny
zapisované buňky se ukládají jako text, takže telefon nezačne mínusem a text
začínající `=` se nevyhodnotí jako vzorec.

## Nasazení (jednorázově)

1. Otevřete připravenou Google tabulku a zvolte **Rozšíření → Apps Script**.
2. Smažte výchozí obsah `Code.gs` a vložte sem obsah souboru
   [`Code.gs`](./Code.gs). Projekt pojmenujte třeba „Přihlášky Šachy Lysice“.
3. V **Nastavení projektu** zkontrolujte časové pásmo **Europe/Prague**.
   Manifest můžete nahradit i obsahem [`appsscript.json`](./appsscript.json)
   (v editoru zapněte *Zobrazit soubor manifestu appsscript.json*).
4. Skript hledá list **`Prihlasy`**. Když se jmenuje jinak, projde všechny
   listy a použije ten, jehož prvních sedm hlaviček odpovídá výše uvedenému
   pořadí. Chcete-li mít jistotu, v editoru vyberte funkci
   `zkontrolujNastaveni` a klikněte na **Spustit** – do protokolu vypíše
   vybraný list a jeho hlavičku.
5. **Nasadit → Nové nasazení → Typ: Webová aplikace**:
   - *Spustit jako:* já (váš účet),
   - *Kdo má přístup:* **Kdokoli** (Anyone),
   - popis třeba „Přihlášky z webu“.
6. Potvrďte **Nasadit**, projděte autorizací (skript potřebuje právo zapisovat
   do tabulky) a zkopírujte **URL webové aplikace**. Musí končit na `/exec`.
7. Ověřte, že adresa po otevření v prohlížeči napíše „Přihlášky fungují“.
   Data z tabulky přes ni nikdo nečte.

Pokud už webovou aplikaci nasazenou máte, nahraďte obsah `Code.gs` a pak
v **Spravovat nasazení → Upravit** zvolte **Verze: Nová verze** a nasaďte.
URL zůstane stejná.

## Napojení webu

Adresa se webu předává při buildu jako proměnná `PUBLIC_PRIHLASKY_ENDPOINT`.

**Lokálně:** vytvořte v kořeni repozitáře soubor `.env`:

```dotenv
PUBLIC_PRIHLASKY_ENDPOINT=https://script.google.com/macros/s/…/exec
```

**Produkce (GitHub Actions):** v repozitáři **Settings → Secrets and variables
→ Actions → Variables** přidejte proměnnou `PUBLIC_PRIHLASKY_ENDPOINT` s touto
URL. Workflow ji při buildu předá do Astro. Není to tajemství – adresa je
vždy vidět ve zdrojovém kódu stránky. Potom pushněte změnu nebo ručně spusťte
workflow *Deploy Astro site to Pages*.

Dokud proměnná není nastavená, formulář se na webu nezobrazí a tlačítko
„Chci hrát“ použije záložní odkaz z turnajového JSONu (e-mail se předmětem
„… – přihláška“). Po zapnutí endpointu vede „Chci hrát“ jednoznačně na
formulář.

## Test a změny

1. Otevřete stránku turnaje, vyplňte formulář a zkontrolujte nový řádek
   v tabulce. Formulář po úspěchu napíše „Děkujeme, přihláška dorazila.
   V žebříčku se objevíte jako …“.
2. Když se řádek neobjeví, otevřete v Apps Scriptu **Spouštění** (Executions),
   klikněte na záznam `doPost` a podívejte se do **Logů**. Skript chyby
   zachytává, aby je mohl vrátit webu, takže spuštění může být označené jako
   dokončené i přesto, že se zápis nepovedl. Nejčastěji nesedí název
   listu/hlavička; to ověří `zkontrolujNastaveni`.
3. Při úpravě kódu použijte **Spravovat nasazení → Upravit → Verze: Nová
   verze**. URL zůstane stejná. Nové nasazení by vytvořilo jinou adresu
   a tu byste museli znovu vložit do `PUBLIC_PRIHLASKY_ENDPOINT`.

## Jak to funguje

- S JavaScriptem odešle stránka JSON přes `fetch` s `Content-Type:
  text/plain`, aby nevznikl CORS preflight. Skript odpoví JSON a stránka
  zobrazí potvrzení bez opuštění webu.
- Bez JavaScriptu (nebo když prohlížeč odpověď na `fetch` nepustí) se formulář
  odešle klasicky jako HTML formulář a skript vrátí jednoduchou stránku
  s poděkováním.
- Skryté pole `web` je honeypot pro roboty. Náhodný token chrání proti
  dvojímu uložení při opakovaném odeslání.
