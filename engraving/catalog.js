export const catalog = {
  whatsapp: '972508889879',
  nativeSharingEnabled: false,
  woods: [
    { id: 'olive-demo', name: 'זית · להמחשה', colors: ['#d6ac74', '#aa713d', '#724522'] },
    { id: 'walnut-demo', name: 'אגוז · להמחשה', colors: ['#a16f4c', '#815038', '#59331e'] },
  ],
  designs: [{
    id: 'temple',
    name: 'בית המקדש',
    photo: 'https://raw.githubusercontent.com/tartwoodwork43-art/-/main/assets/images/laser_engraving_temple.webp',
  }],
  products: [
    { id: 'block', name: 'בלוק עץ', wood: true, size: true, content: ['image', 'text'] },
    {
      id: 'yael-pine',
      name: 'מעמד יין יעל אורן',
      content: ['image', 'text', 'design'],
      // Replace these example coordinates and labels with Tal's approved photos and placement measurements.
      placements: [
        { id: 'upper-demo', name: 'למעלה', direction: 'אופקי', x: 462, y: 268, width: 220, height: 96, degrees: -23 },
        { id: 'lower-demo', name: 'למטה', direction: 'אנכי', x: 661, y: 285, width: 140, height: 100, degrees: 67 },
      ],
    },
  ],
};
