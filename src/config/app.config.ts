export const appConfig = {
    name: process.env.APP_NAME ?? 'Vogue Backend',
    apiTitle: process.env.API_TITLE ?? 'Vogue Backend API',
    swaggerDescription:
        process.env.SWAGGER_DESCRIPTION ?? 'API documentation',
    port: Number(process.env.PORT ?? 3000),
    apiVersion: process.env.API_VERSION ?? 'v0',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
};
