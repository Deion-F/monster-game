# 14: The phone board fits the screen without scrolling

Found while playing 13 on the live site: in a 500 by 900 window the board came to about 903px, so the page could slide a few pixels. In a narrowed desktop window that brought up both scrollbars, because the ground was as wide as the window with its scrollbar.

- The card size on phones now leaves out the space under the buttons as well, which covers the health bars that 13 made thicker, and the extra strip some phones keep free at the bottom. Cards come out about 2px shorter.
- The ground reaches the board's own edges instead of using the window's width.

All 89 tests pass. The height is worked out from the live page: about 893px in the same 900px window. Not seen in a real browser yet.

Status: waiting for the owner's yes to push
