import { ref, onMounted } from 'vue'
import { adminApi } from './adminSession'
export type ReviewItem = {
  id:number; status:string; createdAt:string; amount:number; kind:string; holder:string; accountNumber:string
  borrower:string; principal:number; totalDue:number; amountPaid:number; purpose:string; termMonths:number
}
export const money = (value:number) => new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(value)
export function useReview(group:'loans'|'requests') {
  const items = ref<ReviewItem[]>([])
  const busy = ref(false)
  const error = ref('')
  async function refresh(item?:ReviewItem, decision?:'approve'|'reject') {
    if (busy.value) return
    if (item && decision && !window.confirm('Confirm ' + decision + ' for ' + (item.borrower || item.holder) + ' · ' + money(item.principal ?? item.amount) + '?')) return
    busy.value = true
    error.value = ''
    try {
      if (item && decision) await adminApi(group+'/'+item.id+'/decision',{decision})
      items.value = await adminApi<ReviewItem[]>(group)
    } catch (e) { error.value = (e instanceof Error ? e.message : 'Request failed.')+' Refresh to confirm status.' }
    finally { busy.value = false }
  }
  onMounted(() => refresh())
  return { items,busy,error,refresh }
}
