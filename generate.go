package main

//go:generate sh -c "if [ ! -d frontend/node_modules ]; then if [ -f frontend/package-lock.json ]; then npm --prefix frontend ci; else npm --prefix frontend install; fi; fi && npm --prefix frontend run build"
