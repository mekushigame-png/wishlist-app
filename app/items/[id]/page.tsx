"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string;
  name: string;
  note: string;
  url: string | null;
  purchased: boolean;
  status: string;
  created_at: string;
  updated_at: string;
};

export default function ItemDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItem = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("wishlist_items")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        console.error("detail fetch error:", error);
        setLoading(false);
        return;
      }

      setItem(data);
      setLoading(false);
    };

    fetchItem();
  }, [id]);

  const handleTogglePurchased = async () => {
    if (!item) return;

    const nextPurchased = !item.purchased;
    const nextStatus = nextPurchased ? "購入済み" : "購入予定";
    const nextUpdatedAt = new Date().toISOString();

    const { error } = await supabase
      .from("wishlist_items")
      .update({
        purchased: nextPurchased,
        status: nextStatus,
        updated_at: nextUpdatedAt,
      })
      .eq("id", item.id);

    if (error) {
      console.error("detail update error:", error);
      alert(error.message);
      return;
    }

    setItem({
      ...item,
      purchased: nextPurchased,
      status: nextStatus,
      updated_at: nextUpdatedAt,
    });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-xl mx-auto">読み込み中...</div>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-xl mx-auto">
          <Link href="/" className="text-sm text-blue-600">
            ← 戻る
          </Link>
          <div className="mt-4 bg-white rounded-xl shadow p-4">
            商品が見つかりません
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-xl mx-auto">
        <Link href="/" className="text-sm text-blue-600">
          ← 戻る
        </Link>

        <div className="mt-4 bg-white rounded-2xl shadow p-6">
          <h1 className="text-2xl font-bold mb-4">{item.name}</h1>

          <div className="space-y-3 text-sm">
            <div>
              <span className="font-semibold">状態:</span> {item.status}
            </div>

            <div>
              <span className="font-semibold">備考:</span> {item.note || "なし"}
            </div>

            <div>
              <span className="font-semibold">ID:</span> {item.id}
            </div>
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 bg-black text-white rounded-lg px-4 py-2 text-sm"
              >
                商品ページを開く
              </a>
            ) : (
              <div className="mt-4 text-sm text-gray-400">商品URLはありません</div>
            )}
          </div>

          <div className="mt-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={item.purchased}
                onChange={handleTogglePurchased}
              />
              <span>購入済みにする</span>
            </label>
          </div>
        </div>
      </div>
    </main>
  );
}