<template>
  <div class="cart-list-root">
    <!-- Lista de Productos en Carrito -->
    <div v-if="items.length > 0" class="cart-items-container">
      <div class="row items-center justify-between q-mb-sm q-px-xs">
        <div>
          <div class="text-subtitle1 text-weight-bold" :class="$q.dark.isActive ? 'text-white' : 'text-grey-9'">
            Carrito
          </div>
          <div class="text-caption text-grey-6">
            {{ items.length }} {{ items.length === 1 ? 'producto' : 'productos' }} ·
            {{ unidadesCount }} {{ unidadesCount === 1 ? 'ud' : 'uds' }}
          </div>
        </div>
        <q-btn flat dense no-caps color="negative" icon="delete_sweep" label="Limpiar" @click="$emit('clear')" size="sm" />
      </div>

      <div class="column q-gutter-y-sm cart-items-scroll" :class="{ 'cart-items-scroll--panel': panelMode, 'cart-items-scroll--inline': inlineScroll }">
        <div v-for="(item, index) in items" :key="item.id || index">
          <q-card class="modern-card cart-item-card q-pa-sm" :class="$q.dark.isActive ? 'bg-grey-9' : 'bg-white'">
            <!-- Fila superior: Nombre, precio unitario y subtotal -->
            <div class="row items-start justify-between no-wrap q-mb-xs">
              <div class="row items-center no-wrap col ellipsis q-pr-sm">
                <div class="product-thumb-container q-mr-sm flex flex-center">
                  <q-icon name="inventory_2" size="22px" color="primary" />
                </div>

                <div class="col ellipsis">
                  <div class="text-weight-bold text-body2 ellipsis" :class="$q.dark.isActive ? 'text-white' : 'text-grey-9'">
                    {{ item.producto }}
                  </div>
                  <div class="text-caption text-grey-6 row items-center q-gutter-x-xs">
                    <span>Bs {{ $formatMoney(getUnitPriceBs(item)) }} c/u</span>
                    <span v-if="$valor_dolar" class="text-grey-5">
                      · ${{ $formatMoneyUSD(getUnitPriceBs(item) / $valor_dolar) }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Subtotal por producto (Bs y USD) -->
              <div class="col-auto text-right">
                <div class="text-weight-bold text-body2 text-primary">
                  Bs {{ $formatMoney(item.valor_bs) }}
                </div>
                <div v-if="$valor_dolar" class="text-caption text-grey-6" style="font-size: 11px;">
                  ${{ $formatMoneyUSD(item.valor_bs / $valor_dolar) }}
                </div>
              </div>
            </div>

            <!-- Fila inferior: Stock y controles de cantidad -->
            <div class="row items-center justify-between q-pt-xs cart-item-footer">
              <div class="text-caption text-grey-6" style="font-size: 11px;">
                Stock: {{ item.existencia }}
              </div>

              <div class="row items-center q-gutter-x-xs">
                <div class="cart-stepper-pill row items-center no-wrap" :class="$q.dark.isActive ? 'bg-grey-8' : 'bg-slate-100'">
                  <q-btn
                    flat
                    round
                    dense
                    :icon="item.cantidad <= 1 ? 'delete_outline' : 'remove'"
                    :color="item.cantidad <= 1 ? 'negative' : ($q.dark.isActive ? 'white' : 'grey-8')"
                    size="xs"
                    class="stepper-btn"
                    :title="item.cantidad <= 1 ? 'Eliminar producto' : 'Disminuir cantidad'"
                    @click="$emit('change-qty', { index, delta: -1 })"
                  />

                  <input
                    type="number"
                    inputmode="numeric"
                    class="cart-qty-input text-center text-weight-bold"
                    :class="$q.dark.isActive ? 'cart-qty-input-dark' : 'cart-qty-input-light'"
                    :value="item.cantidad"
                    min="1"
                    :max="item.existencia"
                    @focus="$event.target.select()"
                    @change="onQtyInput(index, $event.target.value, $event)"
                    @keydown.enter="$event.target.blur()"
                    title="Editar cantidad"
                  />

                  <q-btn
                    flat
                    round
                    dense
                    icon="add"
                    color="primary"
                    size="xs"
                    class="stepper-btn"
                    title="Aumentar cantidad"
                    :disable="item.cantidad >= item.existencia"
                    @click="$emit('change-qty', { index, delta: 1 })"
                  />
                </div>

                <q-btn
                  v-if="item.cantidad > 1"
                  flat
                  round
                  dense
                  icon="delete_outline"
                  color="negative"
                  size="sm"
                  title="Quitar del carrito"
                  @click="$emit('remove', index)"
                />
              </div>
            </div>
          </q-card>
        </div>
      </div>

      <!-- Resumen de Totales -->
      <q-card
        v-if="showSummary"
        class="modern-card cart-summary-card q-pa-md q-mt-md"
        :class="$q.dark.isActive ? 'bg-grey-9' : 'bg-white'"
      >
        <div class="row items-center justify-between text-caption text-grey-6 q-mb-xs">
          <span>Total de productos</span>
          <span class="text-weight-bold" :class="$q.dark.isActive ? 'text-grey-3' : 'text-grey-8'">
            {{ unidadesCount }} {{ unidadesCount === 1 ? 'unidad' : 'unidades' }} ({{ items.length }} {{ items.length === 1 ? 'ítem' : 'ítems' }})
          </span>
        </div>

        <q-separator class="q-my-sm" />

        <div class="row items-center justify-between" :class="{ 'q-mb-md': showCheckoutBtn }">
          <span class="text-subtitle1 text-weight-bold" :class="$q.dark.isActive ? 'text-white' : 'text-grey-9'">
            Total a pagar
          </span>
          <div class="text-right">
            <div class="text-h6 text-weight-bold text-primary" style="line-height: 1.2;">
              Bs {{ $formatMoney(totalBs) }}
            </div>
            <div v-if="$valor_dolar" class="text-caption text-grey-6 text-weight-medium">
              ≈ ${{ $formatMoneyUSD(totalBs / $valor_dolar) }}
            </div>
          </div>
        </div>

        <q-btn
          v-if="showCheckoutBtn"
          unelevated
          color="primary"
          class="pill-btn-active full-width text-weight-bold q-py-xs"
          label="Revisar orden"
          icon-right="arrow_forward"
          @click="$emit('checkout')"
        />
      </q-card>
    </div>

    <!-- Estado Vacío -->
    <div
      v-else
      class="empty-cart-container text-center q-py-xl q-px-md flex column flex-center"
      :class="panelMode ? ($q.dark.isActive ? 'modern-card bg-grey-9' : 'modern-card bg-white') : ''"
    >
      <div class="empty-icon-circle q-mb-md flex flex-center">
        <q-icon name="shopping_bag" size="38px" color="primary" />
      </div>
      <div class="text-h6 text-weight-bold q-mb-xs" :class="$q.dark.isActive ? 'text-white' : 'text-grey-9'">
        Aún no has agregado productos
      </div>
      <div class="text-caption text-grey-6" style="max-width: 260px;">
        Busca, selecciona o escanea productos para armar la orden del cliente
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'CartList',
  props: {
    items: {
      type: Array,
      required: true
    },
    total: {
      type: Number,
      default: 0
    },
    totalProductos: {
      type: Number,
      default: 0
    },
    showSummary: {
      type: Boolean,
      default: true
    },
    showCheckoutBtn: {
      type: Boolean,
      default: true
    },
    panelMode: {
      type: Boolean,
      default: false
    },
    inlineScroll: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    unidadesCount() {
      if (this.totalProductos > 0) return this.totalProductos;
      return this.items.reduce((acc, el) => acc + (el.cantidad || 0), 0);
    },
    totalBs() {
      if (this.total > 0) return this.total;
      return this.items.reduce((acc, el) => acc + (el.valor_bs || 0), 0);
    }
  },
  methods: {
    getUnitPriceBs(item) {
      if (item.valor_unitario_bs !== undefined && item.valor_unitario_bs !== null) {
        return item.valor_unitario_bs;
      }
      return item.cantidad ? item.valor_bs / item.cantidad : 0;
    },
    onQtyInput(index, rawValue, event) {
      const parsed = parseFloat(rawValue);
      this.$emit('set-qty', { index, qty: parsed });
      this.$nextTick(() => {
        if (event && event.target && this.items[index]) {
          event.target.value = this.items[index].cantidad;
        }
      });
    }
  }
};
</script>

<style scoped>
.cart-list-root {
  width: 100%;
}

.cart-items-scroll--panel {
  max-height: calc(100vh - 340px);
  overflow-y: auto;
  padding-right: 2px;
}

.cart-items-scroll--inline {
  max-height: 280px;
  overflow-y: auto;
  padding-right: 2px;
}

.cart-item-card {
  border-radius: 14px;
  padding: 10px 12px;
}

.cart-item-footer {
  border-top: 1px dashed rgba(148, 163, 184, 0.25);
  margin-top: 4px;
}

.product-thumb-container {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background-color: var(--q-color-primary-light, #E8F5F1);
  flex-shrink: 0;
}

.bg-slate-100 {
  background-color: #F1F5F9;
}

.cart-stepper-pill {
  border-radius: 9999px;
  padding: 2px 4px;
  gap: 3px;
  border: 1px solid rgba(0, 0, 0, 0.08);
}

.stepper-btn {
  width: 26px;
  height: 26px;
}

.cart-qty-input {
  width: 40px;
  height: 24px;
  border-radius: 6px;
  font-size: 13px;
  padding: 0 2px;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.cart-qty-input-light {
  background-color: #FFFFFF;
  color: #0F172A;
  border: 1px solid #CBD5E1;
}

.cart-qty-input-dark {
  background-color: #1E293B;
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.cart-qty-input:focus {
  border-color: #0D684F !important;
  box-shadow: 0 0 0 2px rgba(13, 104, 79, 0.2) !important;
}

.cart-qty-input::-webkit-outer-spin-button,
.cart-qty-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.cart-qty-input[type=number] {
  -moz-appearance: textfield;
}

.cart-summary-card {
  border-radius: 16px;
}

/* Estado Vacío */
.empty-icon-circle {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background-color: #E8F5F1;
}
</style>
