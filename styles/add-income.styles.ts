import { StyleSheet, Platform } from "react-native";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";

export const styles = StyleSheet.create({


  container:{
    flex:1,
    backgroundColor:Colors.background,
  },


  keyboardView:{
    flex:1,
  },


  headerRow:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    paddingHorizontal:Spacing.lg,
    paddingTop:40,
    paddingBottom:Spacing.lg,
  },


  closeBtn:{
    width:40,
    height:40,
    borderRadius:20,
    alignItems:"center",
    justifyContent:"center",
  },


  content:{
    flexGrow:1,
    paddingHorizontal:Spacing.lg,
    paddingBottom:Spacing.xl,
  },


  card:{
    backgroundColor:Colors.surface,
    borderRadius:BorderRadius.lg,
    padding:Spacing.lg,
  },


  fieldLabel:{
    marginTop:Spacing.md,
  },


  input:{
    borderWidth:1,
    borderColor:Colors.border,
    borderRadius:BorderRadius.md,
    paddingHorizontal:Spacing.md,
    paddingVertical:Spacing.md,
    marginTop:Spacing.sm,
    color:Colors.text.primary,
  },


  textArea:{
    minHeight:100,
    textAlignVertical:"top",
  },


  dropdownRow:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    borderWidth:1,
    borderColor:Colors.border,
    borderRadius:BorderRadius.md,
    padding:Spacing.md,
    marginTop:Spacing.sm,
  },


  saveButton:{
    marginTop:Spacing.xl,
    backgroundColor:Colors.status.success,
    borderRadius:BorderRadius.md,
    paddingVertical:Spacing.md,
    alignItems:"center",
  },


  pickerOverlay:{
    flex:1,
    backgroundColor:"rgba(0,0,0,0.3)",
    justifyContent:"flex-end",
  },


  pickerContainer:{
    backgroundColor:Colors.surface,
    borderTopLeftRadius:BorderRadius.xl,
    borderTopRightRadius:BorderRadius.xl,
    paddingHorizontal:Spacing["2xl"],
    paddingTop:Spacing.lg,
    paddingBottom:Spacing["3xl"],
  },


  pickerTitle:{
    marginBottom:Spacing.md,
    textAlign:"center",
  },


  pickerItem:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    paddingVertical:Spacing.md,
    borderBottomWidth:1,
    borderBottomColor:Colors.divider,
  },


});