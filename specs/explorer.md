# Explorer and navigation

Status: Draft

The explorer is the home page. It is one set of projects seen in different ways, like views of
a modern database. The filter stays when the view changes.

## Views

| View | Best for | Looks like |
| --- | --- | --- |
| Gallery (default) | Being drawn in | Photos of mixed sizes, lead projects larger |
| Timeline | The story over the years | Projects placed by year |
| Connections | What shares what | Projects linked by parts and topics |
| List | Finding quickly | Dense, sortable rows |

Gallery and List come first. Timeline and Connections follow once enough projects have the data.

## Requirements

- **EXP-01** Filters: domain, status, topic, part and year. Values in one filter widen the result,
  different filters narrow it.
- **EXP-02** Each value shows how many projects it would give. Values that give none are disabled.
- **EXP-03** View, filters, search and sorting are in the address, so every state can be shared and
  the back button works.
- **EXP-04** Active filters are always visible and can be removed one by one, also on a phone.
- **EXP-05** On a phone, filters open in a sheet and apply together with a "Show 12 projects" button.
- **EXP-06** Search opens from every page, also with Ctrl+K, and finds projects, parts, topics and notes.
- **EXP-07** An empty result says which filter to remove.
- **EXP-08** Without JavaScript the full gallery and its links still work.

## Navigation

- **EXP-09** The top bar has only Projects, Topics and parts, Chips and boards, About and Search. There is no sidebar tree.
- **EXP-10** Each part and topic has a page listing its projects, reached from the chips on a project.
- **EXP-11** Returning from a project restores the same filters and scroll position.
- **EXP-12** A project ends with related projects and says why each is related, such as "also uses NFC".
- **EXP-13** A table of contents appears only on pages with at least four sections and more than three
  screens of content. It is compact, marks the current section and never takes width from photos.
