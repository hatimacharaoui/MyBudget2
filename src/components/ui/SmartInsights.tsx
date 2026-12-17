import React, { useMemo } from 'react';
import { Lightbulb, TrendingDown, TrendingUp, CalendarClock, Sparkles } from 'lucide-react';
import { Transaction, UpcomingItem, UserProfile } from '../../types/budget';
import { useI18n } from '../../i18n/I18nContext';

interface Props { transactions: Transaction[]; upcoming: UpcomingItem[]; profile: UserProfile; monthKey: string; }
export const SmartInsights: React.FC<Props> = ({ transactions, upcoming, profile, monthKey }) => {
  const { language, formatCurrency, formatDate } = useI18n();
  const labels = {
    en: { title:'Smart insights', subtitle:'Simple observations based on your budget activity.', spend:'Your spending', higher:'is higher than last month.', lower:'is lower than last month.', top:'Your biggest spending category is', due:'You have upcoming payments within 7 days.', positive:'Your income is currently higher than your expenses.', negative:'Your expenses are currently higher than your income.', noData:'Add a few transactions to unlock useful spending insights.', compared:'Compared with the previous month', privacy:'Insights are generated locally from your saved data. No AI service or bank connection is used.' },
    fr: { title:'Analyses intelligentes', subtitle:'Observations simples basées sur votre activité budgétaire.', spend:'Vos dépenses', higher:'sont supérieures au mois dernier.', lower:'sont inférieures au mois dernier.', top:'Votre principale catégorie de dépenses est', due:'Des paiements arrivent dans les 7 prochains jours.', positive:'Vos revenus dépassent actuellement vos dépenses.', negative:'Vos dépenses dépassent actuellement vos revenus.', noData:'Ajoutez quelques transactions pour obtenir des analyses.', compared:'Par rapport au mois précédent', privacy:'Les analyses sont générées localement. Aucun service IA ni connexion bancaire.' },
    es: { title:'Análisis inteligentes', subtitle:'Observaciones basadas en tu actividad presupuestaria.', spend:'Tus gastos', higher:'son superiores al mes pasado.', lower:'son inferiores al mes pasado.', top:'Tu mayor categoría de gasto es', due:'Tienes pagos próximos en los siguientes 7 días.', positive:'Tus ingresos superan actualmente tus gastos.', negative:'Tus gastos superan actualmente tus ingresos.', noData:'Añade algunas transacciones para obtener información.', compared:'Comparado con el mes anterior', privacy:'Los análisis se generan localmente. No se usa IA ni conexión bancaria.' }
  };
  const t = labels[language] || labels.en;
  const insights = useMemo(() => {
    const [year, month] = monthKey.split('-').map(Number);
    const previous = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0,7);
    const sum = (key:string, type:'income'|'expense') => transactions.filter(x=>x.monthKey===key && x.type===type).reduce((a,x)=>a+x.amount,0);
    const currentExpense=sum(monthKey,'expense'), priorExpense=sum(previous,'expense'), income=sum(monthKey,'income');
    const rows: {icon:React.ReactNode;text:string;detail?:string; tone:string}[]=[];
    if (transactions.length===0) return rows;
    if (priorExpense>0) {
      const delta=(currentExpense-priorExpense)/priorExpense;
      if (Math.abs(delta)>=0.05) rows.push({icon:delta>0?<TrendingUp/>:<TrendingDown/>,text:`${t.spend} ${Math.abs(delta*100).toFixed(0)}% ${delta>0?t.higher:t.lower}`,detail:t.compared,tone:delta>0?'warning':'success'});
    }
    const categories = new Map<string,number>();
    transactions.filter(x=>x.monthKey===monthKey&&x.type==='expense').forEach(x=>categories.set(x.categoryName,(categories.get(x.categoryName)||0)+x.amount));
    const top=[...categories.entries()].sort((a,b)=>b[1]-a[1])[0];
    if (top) rows.push({icon:<Sparkles/>,text:`${t.top} ${top[0]}`,detail:formatCurrency(top[1],profile.currency),tone:'neutral'});
    const today=new Date(); today.setHours(0,0,0,0); const limit=new Date(today);limit.setDate(limit.getDate()+7);
    const due=upcoming.filter(x=>{const d=new Date(`${x.dueDate}T00:00:00`);return d>=today&&d<=limit;});
    if (due.length) rows.push({icon:<CalendarClock/>,text:t.due,detail:due.slice(0,2).map(x=>`${x.description} · ${formatDate(x.dueDate)}`).join(' • '),tone:'warning'});
    if (income>0||currentExpense>0) rows.push({icon:income>=currentExpense?<TrendingUp/>:<TrendingDown/>,text:income>=currentExpense?t.positive:t.negative,tone:income>=currentExpense?'success':'warning'});
    return rows.slice(0,3);
  },[transactions,upcoming,monthKey,profile.currency,t,formatCurrency,formatDate]);
  return <section className="rounded-2xl border p-5 space-y-3" style={{background:'var(--card-surface)',borderColor:'var(--border-color)'}}>
    <div className="flex items-center gap-2"><div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--accent-soft)',color:'var(--accent)'}}><Lightbulb size={18}/></div><div><h2 className="font-semibold">{t.title}</h2><p className="text-xs" style={{color:'var(--text-muted)'}}>{t.subtitle}</p></div></div>
    {insights.length===0?<p className="text-sm py-2" style={{color:'var(--text-muted)'}}>{t.noData}</p>:insights.map((item,i)=><div key={i} className="flex gap-3 items-start rounded-xl p-3" style={{background:'var(--bg-surface)'}}><span style={{color:item.tone==='success'?'var(--income)':item.tone==='warning'?'var(--warning)':'var(--accent)'}}>{item.icon}</span><div className="min-w-0"><p className="text-sm font-medium">{item.text}</p>{item.detail&&<p className="text-xs mt-1" style={{color:'var(--text-muted)'}}>{item.detail}</p>}</div></div>)}
    <p className="text-[11px]" style={{color:'var(--text-muted)'}}>{t.privacy}</p>
  </section>;
};
