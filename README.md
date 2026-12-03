# MA Salam Research Group website

A multi-page static website for GitHub Pages. All content lives in one file, `site.json`, and every page is built from it in the browser. The page at `/admin.html` lets you add, edit, reorder and delete content and publish it straight to GitHub, with no server and no cost.

All files sit together in the top level of the repository. Do not put them in sub-folders.

```
index.html          Home: banner, metrics, research cards, recent papers and news
about.html          Biography, career timeline, education, awards
research.html       Research themes, study-site map, field photos
publications.html   All publications with search, filters, citation copy, BibTeX/CSV export
lab.html            Supervision record, members, alumni, join-the-lab
news.html           News, conference presentations, lab album
contact.html        Office details, profile links, message form
credits.html        Licences for third-party photos
admin.html          Content editor (not linked from the site)
site.json           All content
style.css, site.js  Public site styles and script
admin.css, admin.js Admin panel styles and script
favicon.svg         Browser tab icon
portrait.jpg        Portrait of Prof. Salam (Home and About)
award-ceremony.jpg  Research Award ceremony photo (About banner, News, Photo album)
.nojekyll           Tells GitHub Pages to serve files as they are
assets/uploads/     Created automatically when you upload images from the admin panel
```

### Photos

Page banners and research photos are openly licensed images from Wikimedia Commons, loaded directly from Wikimedia. Each one is credited on `credits.html`, as the licences require. Replace any of them with your own photos in the admin panel under **Page banners** and **Research themes** (use **Upload image**). If you remove a Commons photo, also remove its entry under **Image credits**. The map uses OpenStreetMap/CARTO tiles and the Leaflet library.

The portrait and award ceremony photo are his own. Add more of his photos (field visits, events, lab work) under News → Image and Photo album. Lab member photos go under Lab members → Photo, with each person's permission.

## 1. Put the site on GitHub Pages

1. Create a free GitHub account if you do not have one.
2. Create a new **public** repository.
   - Name it `<your-username>.github.io` to get the address `https://<your-username>.github.io/`.
   - Any other name (for example `masalam`) gives `https://<your-username>.github.io/masalam/`.
3. Upload everything in this folder to the repository: **Add file → Upload files**, drag in all files and folders (including `.nojekyll`), then **Commit changes**.
4. Go to **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: main**, folder **/(root)**, then **Save**.
5. Wait one or two minutes. The address appears at the top of the Pages settings.

## 2. Set up the admin panel (one time)

1. Create a token: GitHub → your photo → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - Repository access: **Only select repositories** → pick this repository.
   - Permissions → Repository permissions → **Contents: Read and write**.
   - Choose an expiry date (you can make a new token later).
2. Open `https://<your-site>/admin.html`, click **GitHub settings**, and enter the owner (your username), the repository name, the branch (`main`) and the token. Click **Test connection**, then **Save settings**.

The token stays in your browser only. Tick "Remember the token on this device" only on a computer you trust. Do not commit the token to the repository or share it.

## 3. Everyday editing

- Pick a section on the left, then **Add**, **Edit**, **Delete** (click twice to confirm) or move items with the arrows.
- **Publications → Add publication → Add from DOI** fills the title, authors, journal, year and citation count from Crossref. Pick a topic and save.
- **Refresh citation counts** updates citations for every paper with a DOI from OpenAlex.
- **Upload image** (profile photo, lab members, news, album) resizes the image to at most 1600 px and stores it in `assets/uploads/`.
- **Preview** opens the site with your unpublished changes.
- **Publish to GitHub** commits `site.json`. The live site refreshes in about a minute.
- Unpublished changes are kept in this browser, so closing the tab does not lose them. **Reload from live site** discards them.
- **Download JSON** saves a backup copy. **Import a JSON file** restores one.

Without a token you can still edit, click **Download JSON**, and upload `site.json` to the repository by hand.

## 4. Things to check before going live

The content comes from his Google Scholar, Facebook and ResearchGate profiles, the CV document, the archived masalamlab.com site, the NSTU department page, AD Scientific Index and OpenAlex. Please confirm with Prof. Salam:

- **Metrics** are from Google Scholar on 2 December 2026 (2,577 citations, h-index 31, i10-index 55). Update them under **Metrics** now and then.
- **Publications**: all 113 Google Scholar records are included. 49 have a DOI link; the rest link to a Google Scholar search. Scholar shortens long author lists, so some end in "et al." To add a DOI, edit the item and paste it.
- **NSTU Research Awards (2021, 2023, 2024)** were read from the award plaques in his Facebook cover photo. Confirm the years and add the award categories under **Awards**.
- **Independent University, Bangladesh**: the CV gives 2016-2017 but Facebook does not list it. Check the dates under **Positions**.
- **BSc year** is not known. Add it under **Education**.
- **News** items come from the 2020 archived site and have the year only.
- **Lab members**: only one current member and one alumnus are listed. Add the others.
- **Phone number** is the one on the NSTU department page. Remove it under **Contact** if he prefers email only.
- **Portrait**: upload a photo under **Profile → Portrait photo**. Until then a monogram is shown.
- **Study sites** on the map are placed at approximate town or region level from paper titles. Adjust them under **Study sites (map)**.
- **Research theme texts** summarise his published work. Ask Prof. Salam to read them once.

## Custom domain (optional)

To use your own domain later, add it in **Settings → Pages → Custom domain** and follow GitHub's DNS instructions.
