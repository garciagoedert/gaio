import PublicCard from "../../../components/PublicCard";
export default async function Page({params}){
 const {handle}=await params;
 return <PublicCard type="u" handle={handle}/>;
}
