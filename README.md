# EoS

AST-level code quality scanning: structural analysis, dependency mapping, and health scoring, working from the actual parsed structure of the code rather than pattern-matching on text.

## The problem

Most quick code-quality checks are text-pattern-based — grep for something that looks wrong. That misses structural problems (a function doing too much, a dependency graph that's quietly become circular, a module nobody else references anymore) that only show up once you're actually looking at the parsed structure of the codebase.

## What it does

EoS parses code into an abstract syntax tree and analyzes it structurally: dependency mapping between modules, health scoring for individual files and the codebase as a whole, and flags for the class of problem that text search can't catch because it's about *shape*, not content.

## Part of a system

EoS is the quality-analysis layer in a larger cognitive-infrastructure stack. See [davidkirsch.me/builds](https://davidkirsch.me/builds) for the rest.
