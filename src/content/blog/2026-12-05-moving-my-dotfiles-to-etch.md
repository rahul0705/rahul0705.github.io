---
title: 'Why I Built Etch: Clone Your Dotfiles Repo and Go'
draft: true
description: Why I pinned Etch inside my dotfiles repo so I can preview my setup on a fresh machine with stock Python.
tableOfContents: false
section: Projects
tags:
  - software
  - development
  - dotfiles
  - etch
  - dotbot
coverImage: ../../assets/covers/git.jpg
coverImageAlt: Close-up of syntax-highlighted Python code on a dark screen
---

On a fresh machine, I want to clone my dotfiles repo with its submodules and run the launcher. The repo brings the
version of [Etch](https://www.rm-industries.com/etch/) I've pinned, so I can preview my developer setup without
installing Etch separately or matching versions by hand. For that first plan, I need Git to fetch the checkout and
Python 3.9 or newer on PATH. The core needs nothing from PyPI. If the Windows launcher can't find `python`, it stops
with a message about that requirement.

The immediate trigger was `dotbot-vscode`, the plugin I used to install VS Code extensions, disappearing from its
original home. I mirrored it under my personal account, but the experience made me reconsider how much of my setup
depended on separate pieces I had to keep working together.

## Why keep the tool in the repo?

Chezmoi ships as a single binary and is easy to install. GNU Stow, Nix Home Manager, and Ansible are good options
for their own workflows. I was optimizing for the first run from my dotfiles repo. Its Git submodule records the
exact Etch revision alongside my configuration. I can clone the same commit on macOS, Linux, or native Windows and
get the same engine version.

## What I wanted to keep together

Dotbot had been useful for putting files in the right place. My VS Code setup was a good example of the larger job I
wanted Etch to handle. I wanted to keep my settings, keybindings, and extension list together, even though the paths
and available tools differ by OS. In Etch, I can group that work into one module and let it select the steps that apply
to the current machine.

[My dotfiles](https://github.com/rahul0705/dotfiles) show what that looks like in practice. The
[Git module](https://github.com/rahul0705/dotfiles/blob/main/modules/git/module.conf) is a short map of files to link.
The [VS Code module](https://github.com/rahul0705/dotfiles/blob/main/modules/vscode/module.conf) links the same settings
and keybindings to different paths on macOS, Linux, and Windows. It also declares the Homebrew cask on macOS and
installs missing extensions on macOS and Linux when `code` is available.

I moved the Git module first and kept the files I'd already been using. Before applying changes, I could preview which
links would change and see if a regular file was in the way.
[How Etch plans changes](https://www.rm-industries.com/etch/docs/planning/)

## The constraints I chose

**Keep Python 3.9 as the floor.** On a managed machine, the practical question is which interpreter I'm allowed to
use. I wanted Etch to fit the Python already approved there. Keeping 3.9 compatible is a decision about what Etch can
run on. For a fresh setup, I'd use a maintained Python release.

**Keep the core in the standard library.** With Python and a copy of the source, Etch can start without a virtual
environment, a `pip install` step, or PyPI access. That removes a package-install step from the bootstrap on a
restricted machine. Actions still need their own tools and permissions. A Homebrew action needs Homebrew, and an
installer may need network access. [Etch compatibility policy](https://www.rm-industries.com/etch/docs/compatibility/)

**Run on native Windows.** I wanted to configure the Windows environment from PowerShell or Command Prompt without
requiring WSL. That meant accounting for Windows paths and checking whether the session can create symlinks before
applying changes. My own modules still vary by platform, as the VS Code extension step shows.
[Windows support](https://www.rm-industries.com/etch/docs/windows/)

Those constraints shaped the configuration format. Python added `tomllib` in 3.11, so reading TOML on 3.9 would
require bringing a parser. Standard JSON lacks the comments and trailing commas I wanted for hand-edited config.
I still remembered working through YAML indentation and quoting around home-directory paths when I started Etch in
September 2026. Python literals gave me explicit braces and brackets and a parser already in the standard library.
Etch reads them as data using `ast.literal_eval`.
[Python documentation for `tomllib`](https://docs.python.org/3/library/tomllib.html)

Etch is MIT-licensed and pre-1.0. Plugin and provider APIs can change, and apply has no automatic rollback.

## Start with the Etch template

**Create a repo from the [Etch template](https://github.com/rm-industries/etch-template).** Choose **Use this template**
on GitHub to get a small configuration repo with a pinned Etch checkout. Pick one piece of your current setup, such as
Git or your editor, and use [my dotfiles](https://github.com/rahul0705/dotfiles) as a reference when you build your own
module. The [getting started guide](https://www.rm-industries.com/etch/docs/getting-started/) walks through setup and
your first plan.

I'd especially like to hear from Windows users and anyone whose setup gets stuck before the first plan.
[Report a bootstrap issue](https://github.com/rm-industries/etch/issues/new)
