// all artwork comes from the two KhetiMaster dairy pictures
export const DAIRY_HERO = require('../../assets/dairy/dairy-hero.jpg');
export const DAIRY_ICON = require('../../assets/dairy/dairy-icon.png');

export const CATEGORY_IMAGES = {
  milk: require('../../assets/dairy/cat-milk.jpg'),
  curd: require('../../assets/dairy/cat-curd.jpg'),
  buttermilk: require('../../assets/dairy/cat-buttermilk.jpg'),
  ghee: require('../../assets/dairy/cat-ghee.jpg'),
  butter: require('../../assets/dairy/cat-butter.jpg'),
  paneer: require('../../assets/dairy/cat-paneer.jpg'),
  cheese: require('../../assets/dairy/cat-cheese.jpg'),
  khoa: require('../../assets/dairy/cat-khoa.jpg'),
  other: require('../../assets/dairy/cat-other.jpg'),
};

// the seller's photo, else the picture of its category
export const productImage = (category, url) =>
  url ? { uri: url } : CATEGORY_IMAGES[category] || CATEGORY_IMAGES.other;
