import React from "react";
import {
 View,
 Text,
 StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";


export default function AlertToast({
message,
}:{
message:string;
}){


return (

<View style={styles.container}>


<Ionicons
name="alert-circle"
size={24}
color="#dc2626"
/>


<Text style={styles.text}>
{message}
</Text>


</View>


);


}




const styles=StyleSheet.create({

container:{
position:"absolute",

top:50,
left:20,
right:20,

backgroundColor:"#fef2f2",

padding:15,
borderRadius:12,

flexDirection:"row",
alignItems:"center",

gap:10,

elevation:5,

},


text:{
color:"#991b1b",
fontWeight:"600",
}


});