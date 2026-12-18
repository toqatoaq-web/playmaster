import {useState} from 'react';
import {
  CheckCircle2,
  Coffee,
  Edit3,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  CafeItem,
  ConsoleUnit,
  PaymentMethod,
  UserRole,
} from '../types/lounge';
import {formatMoney} from '../utils/format';

interface CafeViewProps {
  cafeItems: CafeItem[];
  consoles: ConsoleUnit[];
  currency: string;
  userRole: UserRole;
  onAddCafeItem: (item: Omit<CafeItem, 'id'>) => void;
  onUpdateCafeItem: (item: CafeItem) => void;
  onDeleteCafeItem: (id: string) => void;
  onAddOrderToConsole: (consoleId: string, cafeItemId: string, qty: number) => void;
  onCompleteTakeawayOrder: (params: {
    items: {cafeItemId: string; quantity: number}[];
    paymentMethod: PaymentMethod;
    discount: number;
  }) => void;
}

export function CafeView({
  cafeItems,
  consoles,
  currency,
  userRole,
  onAddCafeItem,
  onUpdateCafeItem,
  onDeleteCafeItem,
  onAddOrderToConsole,
  onCompleteTakeawayOrder,
}: CafeViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [cart, setCart] = useState<{cafeItemId: string; quantity: number}[]>([]);
  const [targetMode, setTargetMode] = useState<'takeaway' | string>('takeaway');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discount, setDiscount] = useState(0);

  // Add / Edit Item Modal State
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<CafeItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('مشروبات ساخنة');
  const [itemPrice, setItemPrice] = useState(20);
  const [itemStock, setItemStock] = useState(24);
  const [itemMinAlert, setItemMinAlert] = useState(5);

  const activeConsoles = consoles.filter((c) => c.activeSession !== null);

  const categories = ['الكل', ...Array.from(new Set(cafeItems.map((i) => i.category)))];

  const filteredItems = cafeItems.filter((item) => {
    const matchesCat = selectedCategory === 'الكل' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(search.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  const addToCart = (item: CafeItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.cafeItemId === item.id);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty + 1 > item.stock) return prev;
      if (existing) {
        return prev.map((c) =>
          c.cafeItemId === item.id ? {...c, quantity: c.quantity + 1} : c,
        );
      }
      return [...prev, {cafeItemId: item.id, quantity: 1}];
    });
  };

  const updateCartQty = (cafeItemId: string, delta: number) => {
    const item = cafeItems.find((i) => i.id === cafeItemId);
    if (!item) return;
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.cafeItemId !== cafeItemId) return c;
          const next = Math.min(item.stock, c.quantity + delta);
          return {...c, quantity: next};
        })
        .filter((c) => c.quantity > 0),
    );
  };

  const cartDetails = cart
    .map((c) => {
      const item = cafeItems.find((i) => i.id === c.cafeItemId);
      if (!item) return null;
      return {...c, item, lineTotal: item.price * c.quantity};
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const cartSubtotal = cartDetails.reduce((s, d) => s + d.lineTotal, 0);
  const safeDiscount = Math.min(cartSubtotal, Math.max(0, discount));
  const cartNet = Math.max(0, cartSubtotal - safeDiscount);

  const handleCheckoutOrAttach = () => {
    if (cartDetails.length === 0) return;

    if (targetMode === 'takeaway') {
      onCompleteTakeawayOrder({
        items: cart,
        paymentMethod,
        discount: safeDiscount,
      });
    } else {
      for (const entry of cart) {
        onAddOrderToConsole(targetMode, entry.cafeItemId, entry.quantity);
      }
    }

    setCart([]);
    setDiscount(0);
  };

  const openNewItem = () => {
    setEditingItem(null);
    setItemName('');
    setItemCategory('مشروبات ساخنة');
    setItemPrice(20);
    setItemStock(24);
    setItemMinAlert(5);
    setShowItemForm(true);
  };

  const openEditItem = (item: CafeItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemPrice(item.price);
    setItemStock(item.stock);
    setItemMinAlert(item.minStockAlert);
    setShowItemForm(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    if (editingItem) {
      onUpdateCafeItem({
        ...editingItem,
        name: itemName.trim(),
        category: itemCategory.trim() || 'عام',
        price: Math.max(1, itemPrice),
        stock: Math.max(0, itemStock),
        minStockAlert: Math.max(0, itemMinAlert),
      });
    } else {
      onAddCafeItem({
        name: itemName.trim(),
        category: itemCategory.trim() || 'عام',
        price: Math.max(1, itemPrice),
        stock: Math.max(0, itemStock),
        minStockAlert: Math.max(0, itemMinAlert),
      });
    }
    setShowItemForm(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Right Column: Inventory & Menu Grid */}
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في أصناف الكافيه..."
              className="w-full rounded-xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B82E]"
            />
          </div>
          {userRole === 'admin' && (
            <button
              type="button"
              onClick={openNewItem}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] px-4 py-2.5 text-xs font-extrabold hover:bg-[#e5a920] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة صنف للمخزون</span>
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#F5B82E] text-[#0B0C10]'
                  : 'bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {cafeItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-12 text-center space-y-3">
            <Coffee className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              قائمة الكافيه والمخزون فارغة حالياً
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أضف المشروبات والمأكولات بأسعارها وكميات المخزون الفعلية لتبدأ البيع.
            </p>
            {userRole === 'admin' && (
              <button
                type="button"
                onClick={openNewItem}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة أول صنف</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredItems.map((item) => {
              const lowStock = item.stock <= item.minStockAlert;
              const outOfStock = item.stock <= 0;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {item.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.category}
                      </p>
                    </div>
                    {userRole === 'admin' && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#F5B82E] hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCafeItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#262934]">
                    <div>
                      <div className="text-sm font-extrabold font-mono-tabular text-[#F5B82E]">
                        {formatMoney(item.price, currency)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold flex items-center gap-1 mt-0.5 ${
                          outOfStock
                            ? 'text-red-500'
                            : lowStock
                            ? 'text-amber-500'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        <span>
                          {outOfStock ? 'نفد المخزون' : `المخزون: ${item.stock}`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(item)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-[#0B0C10] border border-slate-700 dark:border-[#262934] text-white px-3 py-2 text-xs font-bold hover:border-[#F5B82E] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#F5B82E]" />
                      <span>إضافة</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Left Column: POS Order Ticket */}
      <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4 sticky top-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#F5B82E]" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              طلب كافيه / تيك أواي
            </h3>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs text-red-500 hover:underline cursor-pointer"
            >
              إفراغ السلة
            </button>
          )}
        </div>

        {/* Target Selection: Takeaway or Active Console */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
            وجهة الطلب
          </label>
          <select
            value={targetMode}
            onChange={(e) => setTargetMode(e.target.value)}
            className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B82E]"
          >
            <option value="takeaway">تيك أواي (فاتورة مستقلة فورية)</option>
            {activeConsoles.map((c) => (
              <option key={c.id} value={c.id}>
                إضافة على جهاز: {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cart Items */}
        {cartDetails.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-[#262934] rounded-xl">
            اختر أصنافاً من القائمة لإضافتها للطلب
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {cartDetails.map((d) => (
              <div
                key={d.cafeItemId}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {d.item.name}
                  </div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    {formatMoney(d.lineTotal, currency)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCartQty(d.cafeItemId, -1)}
                    className="p-1 rounded-lg bg-slate-200 dark:bg-[#17191F] text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold font-mono-tabular">
                    {d.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(d.cafeItemId, 1)}
                    className="p-1 rounded-lg bg-slate-200 dark:bg-[#17191F] text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {targetMode === 'takeaway' && cartDetails.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#262934]">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                خصم ({currency})
              </label>
              <input
                type="number"
                min={0}
                max={cartSubtotal}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                {id: 'cash', label: 'كاش'},
                {id: 'instapay', label: 'إنستاباي'},
                {id: 'vodafone_cash', label: 'فودافون'},
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                  className={`py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    paymentMethod === pm.id
                      ? 'border-[#F5B82E] bg-[#F5B82E] text-[#0B0C10]'
                      : 'border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 dark:border-[#262934] space-y-3">
          <div className="flex items-center justify-between text-base font-extrabold">
            <span className="text-slate-900 dark:text-white">الإجمالي:</span>
            <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
              {formatMoney(targetMode === 'takeaway' ? cartNet : cartSubtotal, currency)}
            </span>
          </div>

          <button
            type="button"
            disabled={cartDetails.length === 0}
            onClick={handleCheckoutOrAttach}
            className="w-full py-3 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#e5a920] disabled:opacity-40 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {targetMode === 'takeaway'
                ? 'تحصيل وإصدار فاتورة تيك أواي'
                : 'ترحيل الطلب إلى الجهاز'}
            </span>
          </button>
        </div>
      </div>

      {/* Add / Edit Item Modal */}
      {showItemForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-4">
              {editingItem ? 'تعديل صنف الكافيه' : 'إضافة صنف جديد للمخزون'}
            </h3>
            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">اسم الصنف</label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="مثال: قهوة تركي / بيبسي كانز"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">التصنيف</label>
                <input
                  type="text"
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  placeholder="مشروبات ساخنة / باردة / سناكس"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">السعر</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">الكمية</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={itemStock}
                    onChange={(e) => setItemStock(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">حد التنبيه</label>
                  <input
                    type="number"
                    min={0}
                    value={itemMinAlert}
                    onChange={(e) => setItemMinAlert(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm cursor-pointer"
                >
                  حفظ الصنف
                </button>
                <button
                  type="button"
                  onClick={() => setShowItemForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#262934] text-sm font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
