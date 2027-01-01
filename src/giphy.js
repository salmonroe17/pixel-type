// GIFs hosted by Giphy, by their Giphy id. Nothing is copied into this project: the app loads each one
// from Giphy when it is shown and redraws it as pixel art in the browser.
// HOME is the Pixel Gif gallery; MORE are extra picks offered in the search window.
const list = (rows) => rows.trim().split('\n').map((r) => { const [id, ...name] = r.trim().split(' '); return { id, name: name.join(' ') }; });

export const GIPHY_HOME = list(`
2UCt7zbmsLoCXybx6t This is fine
6nWhy3ulBL7GSCvKw6 Surprised Pikachu
g01ZnwAUvutuK8GIQn Confused Travolta
RILsqUte1MME7TzQJ9 Blinking guy
dV9O9k4Gt0NNkYkFPY Success kid
3o7P4F86TAI9Kz7XYk Salt Bae
Nx2Lx1RmLadtC Deal with it
3OSo3PPaXdw0U Mind blown
u4styZNRWqR0Y Popcorn
BSx6mzbW1ew7K Nyan cat
g7GKcSzwQfugw Rickroll
3o85xGocUH8RYoDKKs Kermit tea
xRJZH4Ajr973y Imagination
QMkPpxPDYY0fu Cheers
lhfnAjmZQHEpa Facepalm
11qCjC856PSmnm Elmo fire
7NoNw4pMNTvgc Keyboard cat
xSm3sTZID21sjNUkqh Side eye
KGl6euOFeBVIeez0UP Hotline bling
qrwthQPPQrtEk Doge
8CFKqeK9vks3C Grumpy cat
oPu2IgQHwb3Qk Dramatic chipmunk
6Dj7ZWBERpGU0 Eyebrow raise
xT0BKqB8KIOuqJemVW You get a car
iH2IldVkqeLuJ7eJ0L Disaster girl
j6ZlX8ghxNFRknObVk Coffin dance
RltP5Wp1eKkuemOcLX Bernie mittens
l0HU20BZ6LbSEITza John Cena
5hHOBKJ8lw9OM Slow clap
hyyV7pnbE0FqLNBAzs No no no
`);

export const GIPHY_MORE = list(`
SVnVbQAMtTXJm Homer bushes
lsJCkIKV6AT28 Dancing baby
8hSPD2Yn4PuUM Shaq shimmy
FfwdRYpxcZsaI Math lady
Wn74RUT0vjnoU98Hnt Baby Yoda
111ebonMs90YLu Thumbs up
yMaLDA976YtUs Nope
bRTe2TGxczPVH50vxO Vibing cat
LT4MJ2IazuKY0W98Qp Crying
VMO6qeIbr7JRLnLTGw Excited
Z1BTGhofioRxK This is fine
NTur7XlVDUdqM This is fine
3kzJvEciJa94SMW3hN Surprised Pikachu
Qv7WFppXtkqkM Pikachu
decEtFxfWBEJy Confused Travolta
tZ4QzCueTwh2g Blinking
Y5PnpRvm8PVba Success kid
9WnfCqZwkfpiU Salt Bae
GKjO1Ej9uH9rG Homer bushes
ZIHPcum8vBonMjJSoM Deal with it
iVJEhiEdcMNQ4 Whatever
75ZaxapnyMp2w Mind blown
l0NwHXQy3kUSfFF60 Mind blown
NipFetnQOuKhW Popcorn
gx54W1mSpeYMg Nyan cat
sIIhZliB2McAo Nyan cat
lgcUUCXgC8mEo Rickroll
l2GsSPkKjx6ZW Dancing baby
Nw8z2olm0nGHC Kermit tea
4aWiLikxaIkDu Imagination
yziuK6WtDFMly Cheers
1PIGU0cftC2pG Facepalm
go3X4svFhKdzi Shaq
e5kbmb3wX3J1S Elmo fire
yux691Cow5ZxS Keyboard cat
NMkDjJP2ZC29G Unimpressed
l41lIsOThQpma23wA Hotline bling
kekiQX9An5mSc Grumpy cat
8MWOifDTOAPZe Chipmunk
ACZqfCpSGhG8h6HRV6 Eyebrow raise
26gsiCIKW7ANEmxKE Oprah
UeT0nnRnkuaUo Math
JoV2BiMWVZ96taSewG Coffin dance
sA3uLDilwUiRw1Ii6q Baby Yoda
0ZRUrbk7FDn3StTalN Bernie mittens
vYMuK3Wf9jMli John Cena
xpdGL7GkPt5h6 Clapping
1T96TRBBGYThC No
m2Q7FEc0bEr4I Thumbs up
Wjtqf63eB4AWQ Nope
Opgs8NUosTAnRSFYzc Vibing cat
sqdHf81hmZHQA Crying
14fnBD3MQslIGc Okay
n4oKYFlAcv2AU Excited
`);

export const giphySmall = (id) => `https://i.giphy.com/media/${id}/200w.gif`;
export const giphyFull = (id) => `https://i.giphy.com/${id}.gif`;
