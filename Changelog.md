# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
### Added
- Initial NestJS 11 project scaffold
- TypeORM integration with PostgreSQL
- Supabase JWT authentication module
- CRUD for establishments, bookable units, time slots, reservations
- Availability search and booking engine
- DTO validation, global pipes, exception filter
- Rate limiting via ThrottlerModule
- Swagger/OpenAPI documentation at `/api/docs`
- Domain events for reservation and establishment
- Unique index for double-booking prevention

### Changed
- README updated to reflect project features and setup

### Fixed
- N/A

## [0.1.0] - 2026-03-18
### Added
- Project bootstrap and initial entity definitions
- Environment configuration and migration scripts
- Basic test setup (unit and e2e)

