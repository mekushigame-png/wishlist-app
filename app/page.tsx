"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Item = {
  id: string;
  name: string;
  general_name: string | null;
  price: number | null;
  size: string | null;
  note: string;
  url: string | null;
  purchased: boolean;
  status: string;
  priority: number;
  created_at: string;
  updated_at: string;
  image_url: string | null;
};

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [productName, setProductName] = useState("");
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [priority, setPriority] = useState(1);
  const [search, setSearch] = useState("");
  const [showUnpurchasedOnly, setShowUnpurchasedOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("すべて");
  const [imageUrl, setImageUrl] = useState("");
  const [parseUrl, setParseUrl] = useState("");
  const [parsing, setParsing] = useState(false);
  const [generalName, setGeneralName] = useState("");
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [status, setStatus] = useState("候補");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchItems = async () => {
      const { data, error } = await supabase
        .from("wishlist_items")
        .select("*")
        .order("purchased", { ascending: true }) // 未購入が上
        .order("priority", { ascending: true }) // 優先度低い数字が上
        .order("updated_at", { ascending: false }); // 新しい順

      if (error) {
        console.error("fetch error:", error);
        return;
      }

      if (data) {
        setItems(data);
      }
    };

    fetchItems();
  }, []);


  const handleEdit = (item: Item) => {
    setEditingId(item.id);
    setProductName(item.name || "");
    setGeneralName(item.general_name || "");
    setPrice(item.price ? String(item.price) : "");
    setSize(item.size || "");
    setUrl(item.url || "");
    setImageUrl(item.image_url || "");
    setPriority(item.priority || 1);
    setStatus(item.status || "候補");
    setNote(item.note || "");
  };

  

const handleUpdate = async () => {
  if (!editingId || !productName) return;

  const updatedItem = {
    name: productName,
    general_name: generalName,
    price: price ? Number(price) : null,
    size: size,
    note: note,
    url: url,
    image_url: imageUrl,
    priority: priority,
    status: status,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("wishlist_items")
    .update(updatedItem)
    .eq("id", editingId);

  if (error) {
    console.error("update error:", error);
    alert("更新に失敗しました");
    return;
  }

  setItems(
    items.map((item) =>
      item.id === editingId
        ? { ...item, ...updatedItem }
        : item
    )
  );

  setEditingId(null);
  setProductName("");
  setGeneralName("");
  setPrice("");
  setSize("");
  setUrl("");
  setImageUrl("");
  setPriority(1);
  setStatus("候補");
  setNote("");
};

  const handleAdd = async () => {
    if (!productName) return;

    const newItem = {
      name: productName,
      general_name: generalName,
      price: price ? Number(price) : null,
      size: size,
      note: note,
      url: url,
      image_url: imageUrl,
      priority: priority,
      purchased: false,
      status: "購入予定",
    };

    const { data, error } = await supabase
      .from("wishlist_items")
      .insert([newItem])
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      alert(error.message);
      return;
    }

    setItems([data, ...items]);
    setProductName("");
    setNote("");
    setUrl("");
    setPriority(1);
    setImageUrl("");
  };

  const handleDelete = async (id: string) => {
  const confirmDelete = confirm("削除しますか？");
  if (!confirmDelete) return;

  const { error } = await supabase
    .from("wishlist_items")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("delete error:", error);
    alert("削除に失敗しました");
    return;
  }

  // 画面からも削除
  setItems(items.filter((item) => item.id !== id));
};

  const handleParsePaste = () => {
  if (!pasteText) return;

  const getValue = (label: string) => {
    const regex = new RegExp(`${label}:\\s*(.*)`);
    const match = pasteText.match(regex);
    return match ? match[1].trim() : "";
  };

  const name = getValue("商品名");
  const general = getValue("一般名");
  const priceText = getValue("価格");
  const size = getValue("サイズ");
  const priorityText = getValue("優先度");
  const status = getValue("状態");
  const url = getValue("URL");
  const image = getValue("画像URL");
  const note = getValue("備考");

  if (name) setProductName(name);
  if (general) setGeneralName(general);
  if (priceText) setPrice(priceText.replace(/[^\d]/g, ""));
  if (size) setSize(size);
  if (priorityText) setPriority(Number(priorityText));
  if (status) setStatus(status);
  if (url) setUrl(url);
  if (image) setImageUrl(image);
  if (note) setNote(note);
};

  const handleParseUrl = async () => {
  if (!parseUrl) return;

  setParsing(true);

  try {
    const response = await fetch("/api/parse-item", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: parseUrl }),
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.error || "URLの解析に失敗しました");
      return;
    }

    if (result.productName) setProductName(result.productName);
    if (result.generalName) setGeneralName(result.generalName);
    if (result.price) setPrice(String(result.price));
    if (result.size) setSize(result.size);
    if (result.note) setNote(result.note);
    if (result.imageUrl) setImageUrl(result.imageUrl);
    if (result.url) setUrl(result.url);
  } catch (error) {
    console.error("handleParseUrl error:", error);
    alert("URLの解析に失敗しました");
  } finally {
    setParsing(false);
  }
};

  const handleTogglePurchased = async (id: string, currentPurchased: boolean) => {
    const nextPurchased = !currentPurchased;
    const nextStatus = nextPurchased ? "購入済み" : "購入予定";
    const nextUpdatedAt = new Date().toISOString();

    const { error } = await supabase
      .from("wishlist_items")
      .update({
        purchased: nextPurchased,
        status: nextStatus,
        updated_at: nextUpdatedAt,
      })
      .eq("id", id);

    if (error) {
      console.error("update error:", error);
      alert(error.message);
      return;
    }

    setItems(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              purchased: nextPurchased,
              status: nextStatus,
              updated_at: nextUpdatedAt,
            }
          : item
      )
    );
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.includes(search) || item.note.includes(search);

    const matchesUnpurchased = showUnpurchasedOnly ? !item.purchased : true;

    const matchesStatus =
      statusFilter === "すべて" ? true : item.status === statusFilter;

    return matchesSearch && matchesUnpurchased && matchesStatus;
  });

  const getPriorityColor = (priority: number) => {
  switch (priority) {
    case 1:
      return "bg-red-500 text-white";
    case 2:
      return "bg-orange-400 text-white";
    case 3:
      return "bg-yellow-300 text-black";
    case 4:
      return "bg-blue-400 text-white";
    case 5:
      return "bg-gray-300 text-black";
    default:
      return "bg-gray-200";
  }
  };


  return (
    <main className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">欲しい物リスト</h1>
          <div className="text-sm text-gray-600">
            未購入 {items.filter((item) => !item.purchased).length}件 / 全体 {items.length}件
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-4 mb-4 space-y-3">
          <div className="bg-white rounded-2xl shadow p-4 mb-4 space-y-3">
            <div className="font-semibold">URLから自動入力</div>

            <input
              type="text"
              placeholder="商品ページのURLを貼る"
              value={parseUrl}
              onChange={(e) => setParseUrl(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />

            <button
              onClick={handleParseUrl}
              disabled={parsing}
              className="w-full bg-blue-600 text-white rounded-lg py-2 disabled:opacity-50"
            >
             {parsing ? "読み取り中..." : "URLから情報を読み取る"}
            </button>
          </div>
          
          <div className="bg-white rounded-2xl shadow p-4 mb-4 space-y-3">
            <div className="font-semibold">ChatGPTコピペ追加</div>

            <textarea
              placeholder="ChatGPTの結果をそのまま貼る"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 h-32"
            />

            <button
              onClick={handleParsePaste}
              className="w-full bg-green-600 text-white rounded-lg py-2"
            >
              コピペから入力する
            </button>
          </div>

          <input
            type="text"
            placeholder="商品名を入力"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <input
            type="text"
            placeholder="一般名"
            value={generalName}
            onChange={(e) => setGeneralName(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <input
            type="number"
            placeholder="価格"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <input
            type="text"
            placeholder="サイズ"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <textarea
            placeholder="備考を入力"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 h-24"
          />

          <input
            type="text"
            placeholder="商品URLを入力"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <input
            type="text"
            placeholder="画像URL"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />

          <select
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
            className="w-full border rounded-lg px-3 py-2"
          >
            <option value={1}>優先度 1（最優先）</option>
            <option value={2}>優先度 2</option>
            <option value={3}>優先度 3</option>
            <option value={4}>優先度 4</option>
            <option value={5}>優先度 5（低）</option>
          </select>

          {editingId ? (
            <div className="flex gap-2">
              <button
                onClick={handleUpdate}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2"
              >
                更新
              </button>

              <button
                onClick={() => {
                  setEditingId(null);
                  setProductName("");
                  setGeneralName("");
                  setPrice("");
                  setSize("");
                  setUrl("");
                  setImageUrl("");
                  setPriority(1);
                  setStatus("候補");
                  setNote("");
               }}
                className="flex-1 bg-gray-300 text-black rounded-lg py-2"
              >
                キャンセル
              </button>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              className="w-full bg-black text-white rounded-lg py-2"
            >
              追加
            </button>
          )}
        </div>

        <input
          type="text"
          placeholder="商品名・備考で検索"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full mb-4 border rounded-lg px-3 py-2 bg-white"
        />

        <div className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={showUnpurchasedOnly}
            onChange={() => setShowUnpurchasedOnly(!showUnpurchasedOnly)}
            className="mr-2"
          />
          <span>未購入のみ表示</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full mb-4 border rounded-lg px-3 py-2 bg-white"
        >
          <option value="すべて">状態: すべて</option>
          <option value="購入予定">購入予定</option>
          <option value="購入済み">購入済み</option>
        </select>

        <div className="space-y-3">
          {filteredItems.length === 0 ? (
            <div className="bg-white p-4 rounded-xl shadow text-gray-500 text-sm">
              表示できる商品がありません
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className={`bg-white rounded-xl shadow p-4 mb-3 ${
                item.purchased ? "opacity-40" : "border-2 border-red-400 shadow-lg"
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <label className="flex items-start gap-3 flex-1">
                    <input
                      type="checkbox"
                      checked={item.purchased}
                      onChange={() =>
                        handleTogglePurchased(item.id, item.purchased)
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">

                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-40 object-cover rounded-lg mb-2"
                        />
                      )}
                      <div
                        className={`font-bold ${
                          item.purchased ? "line-through text-gray-400" : ""
                        }`}
                      >
                        {item.name}
                      </div>

                      <div
                        className="text-sm text-gray-600 mt-1">
                        価格: {item.price}
                      </div>

                      <div
                        className={`text-xs px-2 py-1 rounded-full inline-block ${getPriorityColor(item.priority)}`}
                      >
                        P{item.priority}
                      </div>

                      <div className="text-sm text-gray-600 mt-1">
                        状態: {item.status}
                      </div>

                      <div className="text-sm text-gray-600 mt-1">
                        備考: {item.note || "なし"}
                      </div>
                    </div>
                  </label>
                </div>

                <div className="flex gap-2 mt-3">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-gray-200 rounded-lg py-1 text-sm text-center"
                    >
                      商品ページ
                    </a>
                  ) : (
                    <div className="flex-1 bg-gray-100 text-gray-400 rounded-lg py-1 text-sm text-center">
                      商品ページ
                    </div>
                  )}

              

                  {item.id ? (
                    <Link
                      href={`/items/${item.id}`}
                      className="flex-1 bg-black text-white rounded-lg py-1 text-sm text-center"
                     >
                      詳細
                    </Link>
                  ) : (
                    <div className="flex-1 bg-gray-300 text-white rounded-lg py-1 text-sm text-center">
                      詳細
                    </div>
                  )}

                  <button
                    onClick={() => handleEdit(item)}
                    className="flex-1 bg-yellow-400 text-black rounded-lg py-1 text-sm text-center"
                  >
                    編集
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 text-sm"
                  >
                    削除
                  </button>

                 
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}