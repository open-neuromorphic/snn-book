{
    description = "A flake for a Python project with pandoc and jupyterbook";

    inputs = {
        nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
        flake-utils.url = "github:numtide/flake-utils";
    };

    outputs = { self, nixpkgs, flake-utils }:
        flake-utils.lib.eachDefaultSystem (system:
        let pkgs = nixpkgs.legacyPackages.${system};
            pypkgs = pkgs.python3Packages;

            # Everything the HTML build needs: MyST itself (via uv) plus node
            # for the build scripts under scripts/.
            htmlInputs = [
                pkgs.python313
                pkgs.nodejs
                pkgs.uv
            ];

            # The PDF additionally needs a LaTeX toolchain, and Inkscape:
            # MyST rasterizes SVG figures to PDF via Inkscape during
            # `make pdf`, and without it those figures fail to convert.
            pdfInputs = htmlInputs ++ [
                pkgs.pandoc
                pkgs.texliveTeTeX
                pkgs.texliveFull
                pkgs.inconsolata-lgc
                pkgs.inkscape
            ];

            bookShellHook = ''
                # numpy (and other manylinux wheels installed by uv) load
                # libstdc++.so.6 / libz.so.1 at runtime. Put them on the
                # loader path so `import numpy` works inside the devshell.
                export LD_LIBRARY_PATH=${pkgs.lib.makeLibraryPath [ pkgs.stdenv.cc.cc.lib pkgs.zlib ]}''${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}

                # Build the venv from the interpreter this devShell provides.
                # Left to itself, uv picks any interpreter it can find and will
                # even download one into ~/.local/share/uv/python, so the venv
                # ends up on a Python the flake never declared
                export UV_PYTHON=${pkgs.python313}/bin/python3
                export UV_PYTHON_DOWNLOADS=never

                # Use uv to sync dependencies from pyproject.toml
                uv sync
                source .venv/bin/activate
            '';
        in {
            devShells.default = pkgs.mkShell {
                buildInputs = pdfInputs;
                shellHook = bookShellHook;
            };

            # The same book build minus the (very large) LaTeX closure, for
            # `make html`. CI uses this so the site job doesn't fetch texlive.
            devShells.html = pkgs.mkShell {
                buildInputs = htmlInputs;
                shellHook = bookShellHook;
            };

            devShells.test = pkgs.mkShell {
                buildInputs = [
                    pkgs.nodejs
                    # Browsers for `npm run plots` (scripts/capture-plots.mjs).
                    # A browser Playwright downloads itself cannot launch here:
                    # it is a plain manylinux binary and nothing puts glib, nss
                    # and the rest on its loader path. These come with theirs.
                    pkgs.playwright-driver.browsers
                ];

                shellHook = ''
                    # Playwright matches browser revisions to the client version,
                    # so package.json pins `playwright` to exactly the version of
                    # playwright-driver in nixpkgs. Raise both together, or the
                    # client looks for a revision these browsers do not carry.
                    export PLAYWRIGHT_BROWSERS_PATH=${pkgs.playwright-driver.browsers}
                    export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

                    npm install
                '';
            };
        }
    );
}
