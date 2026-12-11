Find and remove dead code in [AREA OR "the whole repo"].

Look for unused exports, files, components, feature flags that are always on or off, unused dependencies and commented-out code. Prove each item is unused (search for references, including dynamic imports, config and tests). Remove in small commits, run the full checks after each, and list anything you were not sure about instead of deleting it.
