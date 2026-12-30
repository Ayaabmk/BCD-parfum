'use strict';
// L’ordre du carrousel est indépendant de l’ordre des familles dans le catalogue.
const families = {
  gourmand: {name:'Gourmande', texture:'douceur', dark:'#220e05', light:'#ffce94', hint:'Vanille et caramel', extra:'Vanillée · Homme et mixte'},
  bois: {name:'Boisée', texture:'foret', dark:'#001b20', light:'#9be2e2', hint:'Bois et épices', extra:'Épicée · Homme'},
  ambre: {name:'Ambrée', texture:'resine', dark:'#200803', light:'#ffd3a0', hint:'Ambre et résines'},
  floral: {name:'Florale', texture:'flore', dark:'#230f20', light:'#ffcada', hint:'Roses et fleurs blanches'},
  fruit: {name:'Fruitée', texture:'zeste', dark:'#210002', light:'#f6cbac', hint:'Fruits et agrumes'}
};
const highlights = ['attrape-reve','imagination','althair','apogee','grand-soir'];

// Les évocations et les mots-clés sont des repères sur le style de l’inspiration.
// Ils ne décrivent ni la composition exacte d’un extrait BCD, ni sa tenue.
const perfumes = [
  {
    id:'attrape-reve', name:'Attrape Rêve', family:'fruit', bottle:2, ref:'Attrape-Rêves', house:'Louis Vuitton',
    notes:'Litchi · Pivoine · Cacao', mood:['vif','doux'], time:'soir',
    story:'Imagine un litchi bien frais et des pétales de pivoine. Une touche de cacao donne à ce fruité une profondeur inattendue.'
  },{
    id:'imagination', name:'Imagination', family:'bois', bottle:2, ref:'Imagination', house:'Louis Vuitton',
    notes:'Agrumes · Thé noir · Ambre', mood:['vif','franc'], time:'jour',
    story:'Un zeste d’agrume au-dessus d’une tasse de thé noir. Une fraîcheur nette avec juste assez de chaleur pour habiller une chemise blanche.'
  },{
    id:'grand-soir', name:'Grand Soir', family:'ambre', bottle:4, ref:'Grand Soir', house:'Maison Francis Kurkdjian',
    notes:'Ambre · Benjoin · Vanille', mood:['chaud','franc'], time:'soir',
    story:'La lumière baisse, l’ambre et le benjoin prennent du relief. Une vanille discrète adoucit cet accord résineux à porter le soir.'
  },{
    id:'idole', name:'Idôle', family:'floral', bottle:3, ref:'Idôle', house:'Lancôme',
    notes:'Rose · Jasmin', mood:['vif','doux'], time:'tout',
    story:'Une rose fraîchement coupée, encore perlée de rosée. Le jasmin lui apporte ce côté lumineux qui donne envie de la porter le matin.'
  },{
    id:'althair', name:'Althaïr', family:'gourmand', bottle:2, ref:'Althaïr', house:'Parfums de Marly',
    notes:'Vanille · Praline · Fleur d’oranger', mood:['chaud','franc'], time:'soir',
    story:'Une vanille généreuse, un éclat de fleur d’oranger et le croquant d’une praline. Le genre de gourmandise qu’on préfère quand l’air fraîchit.'
  },{
    id:'apogee', name:'Apogée', family:'floral', bottle:0, ref:'Apogée', house:'Louis Vuitton',
    notes:'Muguet · Jasmin · Magnolia', mood:['vif','doux'], time:'jour',
    story:'Le parfum des petites clochettes de muguet dans un jardin au printemps. Les fleurs blanches prolongent cette sensation de grand air.'
  },{
    id:'meteore', name:'Météore', family:'bois', bottle:4, ref:'Météore', house:'Louis Vuitton',
    notes:'Mandarine · Poivre · Lavande', mood:['franc','vif'], time:'jour',
    story:'Le zeste de mandarine éclate, le poivre pique un peu. Pour les matins où tu veux une fraîcheur qui réveille.'
  },{
    id:'bianco', name:'Bianco', family:'gourmand', bottle:2, ref:'Bianco Latte', house:'Giardini di Toscana',
    notes:'Caramel · Miel · Vanille', mood:['doux','chaud'], time:'tout',
    story:'Pense à un filet de caramel qui fond dans du lait chaud. Le miel et la vanille rendent cette douceur presque crémeuse.'
  },{
    id:'layton', name:'Layton', family:'ambre', bottle:2, ref:'Layton', house:'Parfums de Marly',
    notes:'Pomme · Lavande · Patchouli', mood:['franc','vif'], time:'tout',
    story:'La pomme apporte du croquant, la lavande un côté soigné. Le patchouli donne de la profondeur à cet ambré aussi à l’aise au bureau qu’à dîner.'
  },{
    id:'peach', name:'Peach', family:'fruit', bottle:1, ref:'Bitter Peach', house:'Tom Ford', aliases:'Biter peach',
    notes:'Pêche de vigne · Orange sanguine · Santal', mood:['chaud','doux'], time:'soir',
    story:'Toute la rondeur d’une pêche bien mûre, relevée par la pointe amère de l’orange sanguine. Le santal rappelle la douceur de sa peau.'
  },{
    id:'libre', name:'Libre', family:'floral', bottle:1, ref:'Libre', house:'Yves Saint Laurent', aliases:'YSL',
    notes:'Lavande · Fleur d’oranger', mood:['franc','chaud'], time:'tout',
    story:'D’un côté, la lavande fraîche et aromatique. De l’autre, la chaleur de la fleur d’oranger. Un floral avec du caractère.'
  },{
    id:'male', name:'Mâle', family:'gourmand', bottle:0, ref:'Le Male', house:'Jean Paul Gaultier', aliases:'JPG',
    notes:'Menthe · Lavande · Vanille', mood:['vif','chaud'], time:'tout',
    story:'La menthe et la lavande évoquent la fraîcheur d’un rasage à l’ancienne. La vanille se glisse derrière, douce et familière.'
  },{
    id:'unique', name:'Unique', family:'bois', bottle:2, ref:'Istanbul', house:'Unique’e Luxury',
    notes:'Thé au citron · Caramel · Santal', mood:['doux','chaud'], time:'soir',
    story:'Un thé au citron servi avec un caramel tendre. Le bois de santal fait le lien entre cette fraîcheur acidulée et la douceur du sucre.'
  },{
    id:'poudre', name:'Poudre', family:'floral', bottle:1, ref:'Narciso Eau de Parfum Poudrée', house:'Narciso Rodriguez', aliases:'Narsisco',
    notes:'Musc · Rose · Jasmin', mood:['doux'], time:'tout',
    story:'Le souvenir d’une houppette de poudre sur la peau. Entre la rose et le jasmin, le musc donne à ce floral une douceur de coton.'
  },{
    id:'blanche', name:'Blanche', family:'gourmand', bottle:5, ref:'Blanche Bête', house:'Liquides Imaginaires',
    notes:'Accord lacté · Fleurs blanches', mood:['doux','franc'], time:'soir',
    story:'Des fleurs blanches plongées dans un bain de lait. Une façon de porter la gourmandise quand tu aimes aussi les bouquets.'
  },{
    id:'immensite', name:'L’Immensité', family:'fruit', bottle:0, ref:'L’Immensité', house:'Louis Vuitton',
    notes:'Pamplemousse · Gingembre · Ambre', mood:['vif','franc'], time:'jour',
    story:'Le pamplemousse laisse une légère amertume. Le gingembre y ajoute du piquant, comme une boisson glacée en plein soleil.'
  },{
    id:'sucre-noir', name:'Sucre Noir', family:'gourmand', bottle:1, ref:'Sucre Noir', house:'Arte Profumi',
    notes:'Sucre de canne · Vanille · Orchidée', mood:['chaud','doux'], time:'tout',
    story:'Ouvre un bocal où une gousse de vanille a parfumé le sucre. On retrouve cette douceur simple, avec une nuance d’orchidée.'
  },{
    id:'vert-malachite', name:'Vert Malachite', family:'bois', bottle:3, ref:'Vert Malachite', house:'Armani Privé',
    notes:'Lys · Épices douces', mood:['franc','doux'], time:'soir',
    story:'Le lys donne le ton avec ses grands pétales blancs. Un soupçon d’épices souligne le côté vert de la fleur et lui donne du relief.'
  },{
    id:'power', name:'Power', family:'ambre', bottle:2, ref:'Power of You', house:'Emporio Armani',
    notes:'Fruit de la passion · Vanille', mood:['vif','chaud'], time:'jour',
    story:'Le jus acidulé d’un fruit de la passion sur une crème vanillée. Un ambré solaire pour les amoureux des fruits exotiques.'
  },{
    id:'beau', name:'Beau', family:'gourmand', bottle:1, ref:'Le Beau', house:'Jean Paul Gaultier', aliases:'JPG',
    notes:'Bergamote · Bois de coco · Fève tonka', mood:['vif','doux'], time:'jour',
    story:'La bergamote apporte de l’éclat au bois de coco. La fève tonka laisse une impression d’amande douce et de vacances au soleil.'
  }
];
