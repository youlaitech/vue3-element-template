import { createApp } from "vue";
import App from "./App.vue";

import "element-plus/theme-chalk/dark/css-vars.css";
import "@/styles/index.scss";
import "uno.css";

import { setupDirective } from "@/directives";
import { setupRouter } from "@/router";
import { setupStore } from "@/stores";
import { setupPermissionGuard } from "@/router/guards";

const app = createApp(App);

setupDirective(app);
setupRouter(app);
setupStore(app);

setupPermissionGuard();

app.mount("#app");
