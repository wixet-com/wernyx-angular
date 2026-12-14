# @wernyx/api

What every frontend of a [Wernyx](https://github.com/wixet-com/wernyx) API has in common, on top of the client orval generates: an interceptor for the base URL, the Bearer token and typed `ApiError`s, TanStack Query, cursor listings described by the contract, the contract's body rules and the server's validation errors in Signal Forms, and error texts. Its bins `wx-api-lists` and `wx-api-forms` generate typed code from the OpenAPI document.

Part of [wernyx-angular](https://github.com/wixet-com/wernyx-angular), the Angular libraries of [Wernyx](https://github.com/wixet-com/wernyx).

## Usage

```ts
providers: [
  provideWxApi({ baseUrl: environment.apiUrl }), // without baseUrl: same origin (/api/...)
  provideApiCredentials(() => inject(WxAuthSession)), // who provides the token
];
```

## Documentation

- [Guide](https://github.com/wixet-com/wernyx-angular/blob/main/docs/api.md)

## License

[MIT](https://github.com/wixet-com/wernyx-angular/blob/main/LICENSE)
