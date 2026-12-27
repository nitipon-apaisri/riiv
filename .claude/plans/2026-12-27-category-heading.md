# A line under each category heading

**Status:** approved on 2026-12-27. Done

Goal: the progress of a category reads the same whatever its name, its count or the layout. The look is version B of the [design](https://claude.ai/artifact/5gSSY3PyGNCq9xDauKAWRB). Branch: `feat/category-heading`, from `develop`.

Today the bar fills the space between the name and the count, so its length depends on both, and a finished category gets the most amber.

## Steps

- [x] **Heading** (`Group.tsx`): the name and the pencil on the left, the count on the right. The bar goes below them, 2 px high, from the start of the name to the end of the count. A long name is still cut short.
- [x] **Color:** always amber, as before. The plan had gray for a finished category. The owner tried it and missed the color.
- [x] **Table layout** (`ItemRow.tsx`): no line above the first row of a category, because the bar is already there.
- [x] **Docs:** an entry in `docs/DECISIONS.md`, and the line there that says amber is for the progress bars.

## Checks

- [x] End-to-end, one new test: in the List layout, the bars of two categories in the same column start and end at the same place, with a short and a long name and with counts of different digits.
- [x] The end-to-end tests that drag or move a category, because the heading is what is dragged.
- [x] `pnpm lint`, `format:check`, `typecheck` and `test`. Then screenshots of all four layouts in light and dark, and of an empty category.

## Choices

- **It stays a `<progress>`,** so screen readers hear the same as now.
- **The count stays as "15/17",** because it says in text what the line shows.
- **An empty category** keeps the plain, unfilled line.
- **In the icon grid** the line is as wide as its category, so it shows which apps belong together. Its length still differs there, on purpose.
- **Cost:** every heading is 8 px taller.

**Not included:** the Hidden section, which has no progress, and the layouts themselves.
