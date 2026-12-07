---
title: 'Why I Built Etch: Clone Your Dotfiles Repo and Go'
draft: false
description: Why I pinned Etch inside my dotfiles repo so I can preview my setup on a fresh machine with stock Python.
tableOfContents: false
section: Projects
tags:
  - software
  - development
  - dotfiles
  - etch
  - dotbot
coverImage: ../../assets/covers/moving-my-dotfiles-to-etch.jpg
coverImageAlt: A laptop and external monitor on a wooden desk in a dimly lit workspace
---

<!-- cspell:words Dotbot chezmoi -->

Setting up a new machine should start with my dotfiles repo. I clone it with its submodules and run `./etch` on macOS or
Linux, or `.\etch.cmd` on Windows. The repo pins [Etch](https://www.rm-industries.com/etch/), a tool that uses
declarative modules to link dotfiles, install packages, and configure editors. The launcher shows me a plan before I
apply changes.

That first plan needs Git to fetch the repo and Python 3.9 or newer on PATH. Etch needs nothing from PyPI.

I learned that workflow from [Dotbot](https://github.com/anishathalye/dotbot). My Dotbot setup already kept the
installer in the repo alongside the files it linked, and I'd still recommend Dotbot if it fits your setup.

## From Dotbot to Etch

When the `dotbot-vscode` plugin disappeared from its original home, I reconsidered how I set up the rest of my machine.
I wanted the workflow I'd learned from Dotbot to cover packages and editor setup as well as dotfiles, including on
native Windows. I also wanted to preview the changes before applying them.

**Why not chezmoi?** [chezmoi](https://www.chezmoi.io/) is easy to install as a single binary. I wanted my dotfiles repo
to record the exact engine revision, so cloning the same config commit gets the same version of Etch.

Submodules add a step to cloning. If I forget to initialize Etch, the template launcher tells me how to do it. Updating
Etch means deliberately bumping the pin in my dotfiles repo. That's how I keep the configuration and engine on the
versions I tested together.

## The constraints I chose

**Keep Python 3.9 as the floor.** On a managed machine, the practical question is which interpreter I'm allowed to use.
I wanted Etch to fit the Python already approved there. For a fresh setup, I'd use a maintained Python release.

**Keep the core in the standard library.** With Python and a copy of the source, Etch can start without a virtual
environment, a `pip install` step, or PyPI access. That removes a package-install step from the bootstrap on a
restricted machine. Actions still need their own tools and permissions. A Homebrew action needs Homebrew, and an
installer may need network access. [Etch compatibility policy](https://www.rm-industries.com/etch/docs/compatibility/)

**Run on native Windows.** I wanted to configure the Windows environment from PowerShell or Command Prompt without
requiring WSL. That meant accounting for Windows paths and checking whether the session can create symlinks before
applying changes. If the launcher can't find `python`, it stops and tells me that Python 3.9 or newer must be on PATH.
[Windows support](https://www.rm-industries.com/etch/docs/windows/)

For configuration, I wanted something that felt like JSON, with comments and trailing commas. I'd spent time fiddling
with indentation and quoting home-directory paths in my old Dotbot YAML. TOML would have meant bringing a parser for
Python 3.9, since Python added its built-in TOML reader in 3.11. Python's literal syntax gave me the format I wanted,
and the standard library can read it as plain data.
[Python's TOML reader](https://docs.python.org/3/library/tomllib.html)

## What I manage with Etch

[My dotfiles](https://github.com/rahul0705/dotfiles) show what an Etch repo looks like in practice. The
[Git module](https://github.com/rahul0705/dotfiles/blob/main/modules/git/module.conf) is a short map of files to link.
The [VS Code module](https://github.com/rahul0705/dotfiles/blob/main/modules/vscode/module.conf) links the same settings
and keybindings to different paths on macOS, Linux, and Windows. It also declares the Homebrew cask on macOS and
installs missing extensions on macOS and Linux when `code` is available.

I moved the Git module first and kept the files I'd already been using. Before applying changes, I could preview which
links would change and see if a regular file was in the way.
[How Etch plans changes](https://www.rm-industries.com/etch/docs/planning/)

Etch is MIT-licensed and pre-1.0. Plugin and provider APIs can change, and apply has no automatic rollback. The core has
no secret-manager integration today. If that's central to your dotfiles setup, I'd look at
[chezmoi's password manager integrations](https://www.chezmoi.io/user-guide/password-managers/).

## Start with the Etch template

**Create a repo from the [Etch template](https://github.com/rm-industries/etch-template).** Choose **Use this template**
on GitHub to get a small configuration repo with a pinned Etch checkout. Pick one piece of your current setup, such as
Git or your editor, and use [my dotfiles](https://github.com/rahul0705/dotfiles) as a reference when you build your own
module. The [getting started guide](https://www.rm-industries.com/etch/docs/getting-started/) walks through setup and
your first plan.

I'd especially like to hear from Windows users and anyone whose setup gets stuck before the first plan.
[Report a bootstrap issue](https://github.com/rm-industries/etch/issues/new)
