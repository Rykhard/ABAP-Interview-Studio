# Studio Horizon

The interface follows the Horizon concept for the shell and colors. The study flow combines a subject directory, a continuous reading list and a focused answer with a question list beside it. It is an independent study site. The interface uses portable HTML, CSS and JavaScript with no UI5 runtime dependency.

## Reading flow

The first part of the HTML contains the localized topic directory. The links use the same URL fragments as the full catalogue. Accept a topic selection while the questions are still arriving. Preserve keyboard focus when the full controls take over and skip the directory for direct question links. Keep the printed handbook reachable without JavaScript.

Start with six areas and a single level selection. Show a short description of each area and an accessible count for each topic. Keep level and topic order visible on return. A compact link to the last question is the only personalized content on the home screen.

Use the short-answer list for scanning a topic. Align its heading with the directory and limit reading text to 76ch. Let code and diagrams use the available width. Keep examples, errors, sources and code one action away. Opening a full question retains the order of the previous filter, path or collection. A direct link uses the whole topic, grouped by section. Finish with sources and the next question. Keep Compare, Add to collection and Save together in the question header. Preserve modified link clicks and browser navigation.

Keep the query when a reader opens Quick view. Give the preview its own action to open the full answer. Compare shows short decision criteria for curated pairs and the original question text, short answer and pitfall for two custom choices. Keep column labels visible while scrolling on a phone.

Zen hides navigation and keeps its exit in the header. Interview planning, rapid rounds and coding remain separate destinations. Start with a short series of relevant exercises and keep the full library one click away.

## Guided lessons

Keep the lesson title and its scenario together. Use a single searchable directory grouped by topic. The reader can open a lesson from any linked question. Returning to the directory restores the filter, scroll position and keyboard focus.

Use the same numbered controls for authored steps and interactive examples. Keep back, next and restart in stable positions. Show the previous and current values side by side only when they differ. Animate the selected number and changed values briefly. Respect reduced motion and leave the full result readable without animation.

## Visual system

For portable copies opened directly from disk, use system fonts. The hosted version can request the supplied font subsets from its own origin. Both variants use the same sizes and line spacing.

The shared palette lives in [theme.css](shared/theme.css). Both light and dark themes use one action color and a distinct neutral surface for reading. The starting palette uses white, a #F4F6FA canvas, #142D44 text and #0064D9 for primary actions. A filled button indicates a choice or primary action. An inset line and a pale background mark the active navigation item. Reserve green for positive states. Use a light outline and a subtle background for an answer caveat. Keep warning colors for actions that require attention.

Use the system Segoe family where available. Host the fallback Latin and Cyrillic text and monospaced fonts with their licenses. Maintain a readable column at each text size. Preserve whitespace and horizontal scrolling inside code. A narrow screen gets a lower navigation bar, full-width lists and an optional drawer. At larger widths a dedicated question list replaces the topic index during focused reading.

In Explanation, put the short answer first, then a worked situation and a pitfall. Longer notes, sources and interview prompts are optional disclosures. In Code, lead with the listing and keep the same answer below it. Preserve open details when changing formats. Use `technical-text.js` for syntax such as annotations, field references and ABAP statements. When there is no code, emphasize at most two key concepts per passage.

## Sign-in and account

Open a single list of sign-in methods on all three pages. Offer registration separately and leave persistence off by default. Keep the study planner in the main navigation. Signed-in readers manage import, shared links, security and privacy in the account dialog. Keep the account dialog out of candidate presentation mode.

The local files in `public/assets/sign-in/` come from the [Google Identity sign-in assets](https://developers.google.com/identity/branding-guidelines) and the [GitHub brand toolkit](https://brand.github.com/foundations/logo). Google uses the Android + Web icon-only square at double resolution. GitHub uses the black and white Invertocat. Load the appropriate assets only when a provider is offered. These marks identify the sign-in providers.

## Reading layout

Give the directory, topic lists and saved questions the same two gutters inside the space beside the navigation. Center the shared frame on wide displays. Keep prose at a readable measure and allow code and diagrams to use the available width. Center the level badge beside the identifier independently of the size of the save button.

Desktop search, Zen, type, theme, assistant and account actions use the same icon slots and localized hints. Keep the two language codes visible. The phone moves search into its labeled bottom bar. The sign-in dialog retains provider names beside the official marks.

An older hosted tab can offer a newer library revision beside Search or inside the mobile menu. Check the static root with a credential-free HEAD request when the reader returns or navigates, at most once every ten minutes. Skip startup and local files. Keep updates optional, wait for account changes to save and restore the reading position without overwriting newer bookmarks from another tab.

## Interaction checks

- Keep search reachable from the header or phone bar and through Ctrl/Cmd + K. Restore focus after Escape, including inside the comparison picker.
- Support keyboard, mouse and touch. Leave arrow keys available to form controls, examples, code and modal dialogs.
- Respect reduced motion. Use short transitions for active selections and disclosure only.
- Exercise both locales, opposite color schemes, 320-pixel widths, saved lists, long topics and offline entry pages.
- Preserve the existing storage keys and canonical question IDs. Treat browser storage as optional.
