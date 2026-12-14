# @wernyx/auth

Provider-independent session for Angular: the user in signals, an API token kept only in memory and renewed early, the cache cleared before another identity is published, tabs kept in step, and guards. Each provider is an adapter in its own entry point; `@wernyx/auth/better-auth` is the Better Auth one.

Part of [wernyx-angular](https://github.com/wixet-com/wernyx-angular), the Angular libraries of [Wernyx](https://github.com/wixet-com/wernyx).

## Usage

```ts
providers: [
  provideWxAuthSession(() => ({
    adapter: betterAuthAdapter({ baseURL: `${location.origin}/auth` }),
    onIdentityChange: injectApiCacheReset(),
  })),
];
```

## Documentation

- [Guide](https://github.com/wixet-com/wernyx-angular/blob/main/docs/auth.md)

## License

[MIT](https://github.com/wixet-com/wernyx-angular/blob/main/LICENSE)
