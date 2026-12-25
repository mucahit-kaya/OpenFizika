# Contributing to OpenFizika

For a bug report, include the platform, initial conditions, steps to reproduce
and the expected and observed results. For a new experiment, describe the
question a student should be able to answer.

## Scientific review

The project maintainer is a physicist and checks selected calculations by
hand. For free fall, automated tests also compare the C++ results with
an independently derived analytical reference.

When changing a physical model, state the assumptions, SI units, sign
convention and valid range. Derive expected results separately from the
implementation. Include a boundary case and a deliberately incorrect result
that the tests must reject.

For example, after one second of free fall from rest at 40 m with no drag
and g = 9.81 m/s², the height is 35.095 m. With upward positive, the vertical
velocity is −9.81 m/s. A result of +9.81 m/s has the right speed but the
wrong direction.

In the pull request, list the automated checks you ran and identify any
calculations you checked by hand. If another physicist reviewed the work,
describe what they checked and link to their review with permission.
See [ADR-004](docs/decisions/ADR-004-scientific-validation.md) for tolerances
and validation criteria.

## AI-assisted development

OpenFizika uses AI tools to help write code, tests and documentation.
Contributors are responsible for understanding and reviewing their changes,
testing them where applicable and checking the origin and licenses of
included material. Describe substantial AI assistance and how you checked
the results in your pull request. Follow the submission rules of each
distribution channel.

## Before submitting

Follow the [verification instructions](README.md#verification) and run the
checks relevant to your change. Report any checks you could not run.
