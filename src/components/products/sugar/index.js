import { CommandLineIcon } from '@heroicons/react/24/solid';

export const sugar = {
  name: 'Sugar',
  headline: 'Create Candy Machines easily',
  description: 'Create Candy Machines easily',
  navigationMenuCatergory: 'Dev Tools',
  path: 'smart-contracts/candy-machine/sugar',
  // The Sugar docs belong to the Candy Machine product. This entry is only a card.
  isPageFromProduct: () => false,
  icon: <CommandLineIcon />,
  github: 'https://github.com/metaplex-foundation/sugar',
  className: 'accent-sky',
  deprecated: true,
  replacement: {
    name: 'MPLX CLI',
    href: '/dev-tools/cli',
  },
  sections: [
  ],
  localizedNavigation: {
    en: {
      headline: 'Create Candy Machines easily',
      description: 'Create Candy Machines easily'
    },
    ja: {
      headline: 'Candy Machineを簡単に作成',
      description: 'Candy Machineを簡単に作成'
    },
    ko: {
      headline: 'Candy Machine 쉽게 만들기',
      description: 'Candy Machine을 쉽게 만들 수 있습니다'
    }
  }
}
